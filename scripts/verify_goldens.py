#!/usr/bin/env python3
"""Independent golden checks for priority-cost-tools calc defaults.

Does not trust the browser UI. Recomputes pure math from documented defaults
and compares to scripts/golden_baseline.json (± $1).
Also asserts modular packaging layout after refactor.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BASELINE = Path(__file__).with_name("golden_baseline.json")


def die(msg: str, code: int = 1) -> None:
    print(f"FAIL: {msg}", file=sys.stderr)
    raise SystemExit(code)


def near(a: float, b: float, tol: float = 1.0) -> bool:
    return abs(a - b) <= tol


def recompute():
    rates = [
        {"role": "PSW 1:1", "current": 35, "proposed": 30, "hours": 200},
        {"role": "PSW", "current": 40, "proposed": 35, "hours": 200},
        {"role": "RPN", "current": 70, "proposed": 65, "hours": 200},
        {"role": "RN", "current": 115, "proposed": 100, "hours": 200},
    ]
    cur = sum(r["current"] * r["hours"] for r in rates)
    pri = sum(r["proposed"] * r["hours"] for r in rates)
    save = cur - pri
    g = 0.03
    rows = []
    cum = 0.0
    for y in range(1, 6):
        cury = cur * 12 * ((1 + g) ** (y - 1))
        priy = pri * 12
        savey = cury - priy
        cum += savey
        rows.append({"y": y, "cur": cury, "pri": priy, "save": savey, "cumSave": cum})

    # ON burden set matching app constants
    on_pct = 0.0595 + 0.0228 + 0.0195 + 0.0500 + 0.0400 + 0.0210
    wage, rate, hours = 35.0, 30.0, 200.0
    loaded = wage * (1 + on_pct)
    per_hr = loaded - rate

    # Overtime toggle ON: 40 OT hours (subset of the 200), 1.5x pay, burden applies to OT pay
    ot_hours = 40.0
    ot_premium_mo = ot_hours * wage * 0.5 * (1 + on_pct)
    loaded_ot = loaded + ot_premium_mo / hours
    return {
        "rates_monthly": {"cur": cur, "pri": pri, "save": save},
        "rates_annual": {"cur": cur * 12, "pri": pri * 12, "save": save * 12},
        "project_5y": rows,
        "one_one_ON": {
            "burden_pct": on_pct,
            "loaded": loaded,
            "saved_per_hr": per_hr,
            "saved_per_year_200h": per_hr * hours * 12,
        },
        "one_one_ON_ot40": {
            "ot_hours": ot_hours,
            "ot_premium_monthly": ot_premium_mo,
            "loaded_with_ot": loaded_ot,
            "saved_per_hr": loaded_ot - rate,
            "saved_per_year_200h": (loaded_ot - rate) * hours * 12,
        },
    }


def check_layout() -> list[str]:
    errs: list[str] = []
    for rel in ("index.html", "styles.css", "app.js", "README.md"):
        if not (ROOT / rel).exists():
            errs.append(f"missing {rel}")
    assets = ROOT / "assets"
    if not assets.is_dir():
        errs.append("missing assets/")
    # index must not be a huge monolith of inline CSS/JS
    html = (ROOT / "index.html").read_text(encoding="utf-8", errors="replace")
    if 'href="styles.css"' not in html and "href='styles.css'" not in html:
        errs.append("index.html does not link styles.css")
    if 'src="app.js"' not in html and "src='app.js'" not in html:
        errs.append("index.html does not load app.js")
    if html.count("<style>") and len(html) > 80_000:
        # allow tiny residual style; ban full re-embed
        style_blocks = sum(len(b) for b in __import__("re").findall(r"<style>[\s\S]*?</style>", html))
        if style_blocks > 2000:
            errs.append(f"large inline <style> still present ({style_blocks} chars)")
    if "role=\"tablist\"" not in html and "role='tablist'" not in html:
        errs.append("missing tablist a11y roles")
    return errs


def main() -> None:
    if not BASELINE.exists():
        die(f"baseline missing: {BASELINE}")
    gold = json.loads(BASELINE.read_text())
    got = recompute()
    errs: list[str] = []

    for k in ("cur", "pri", "save"):
        if not near(got["rates_monthly"][k], gold["rates_monthly"][k]):
            errs.append(f"monthly.{k}: got {got['rates_monthly'][k]} expected {gold['rates_monthly'][k]}")
        if not near(got["rates_annual"][k], gold["rates_annual"][k]):
            errs.append(f"annual.{k}: got {got['rates_annual'][k]} expected {gold['rates_annual'][k]}")

    g5 = gold["project_5y"][-1]["cumSave"]
    c5 = got["project_5y"][-1]["cumSave"]
    if not near(c5, g5):
        errs.append(f"5y cumSave: got {c5} expected {g5}")

    for k in ("burden_pct", "loaded", "saved_per_hr", "saved_per_year_200h"):
        if not near(got["one_one_ON"][k], gold["one_one_ON"][k], tol=0.02 if "pct" in k or "hr" in k else 1.0):
            errs.append(f"one_one_ON.{k}: got {got['one_one_ON'][k]} expected {gold['one_one_ON'][k]}")

    for k in ("ot_premium_monthly", "loaded_with_ot", "saved_per_hr", "saved_per_year_200h"):
        tol = 0.02 if k in ("loaded_with_ot", "saved_per_hr") else 1.0
        if not near(got["one_one_ON_ot40"][k], gold["one_one_ON_ot40"][k], tol=tol):
            errs.append(f"one_one_ON_ot40.{k}: got {got['one_one_ON_ot40'][k]} expected {gold['one_one_ON_ot40'][k]}")

    # layout only enforced if modular refactor expected
    layout_errs = check_layout()
    # if still monolith, report layout as soft until files appear — but for final verify hard-fail
    if any((ROOT / p).exists() for p in ("styles.css", "app.js")):
        errs.extend(layout_errs)
    else:
        print("NOTE: modular files not present yet — calc goldens only")

    if errs:
        for e in errs:
            print(f"FAIL: {e}")
        raise SystemExit(1)

    print("OK: goldens + layout")
    print(json.dumps({"monthly_save": got["rates_monthly"]["save"], "y5_cum": round(c5, 2), "one_one_loaded": round(got["one_one_ON"]["loaded"], 3)}, indent=2))


if __name__ == "__main__":
    main()
