# Priority Cost Tools 

Client-facing **cost-analysis hub** for Priority Healthcare Staffing Solutions meetings:

1. **Temp Staffing** — live rate comparison, charts, multi-year outlook, image export  
2. **Permanent Placement** — placement fee vs in-house hire / temp cover  
3. **1:1 true cost** — province-aware employer burden vs all-in Priority 1:1 rate  

Figures are **illustrative** and recalculate from editable inputs. They are **not contracted pricing**.

## Open locally

```bash
cd priority-cost-tools
# any static server works; file:// also works for local preview
python3 -m http.server 8765
# open http://localhost:8765
```

Or open `index.html` directly in a browser (Chart.js loads from CDN — needs network).

## Package layout

| Path | Role |
|------|------|
| `index.html` | Structure, tabs, forms |
| `styles.css` | Brand + layout + print + a11y polish |
| `app.js` | Calculators, charts, export, report overlay |
| `assets/logo.png` | Brand mark |
| `scripts/golden_baseline.json` | Default calc oracle |
| `scripts/verify_goldens.py` | Independent math + layout checks |

## Verify calculator defaults

```bash
python3 scripts/verify_goldens.py
```

Expects default mix: monthly save **$6,000**, year-1 annual save **$72,000**, 5-year cumulative ≈ **$552,901**, ON 1:1 loaded wage ≈ **$42.45/hr**. With the 1:1 overtime toggle on (40 OT hrs/mo of the 200, paid at 1.5× with statutory burden), ON loaded cost ≈ **$46.69/hr**.

## Brand

Navy `#1b2440` · Azure `#10A0DF` · Archivo + IBM Plex Mono.

## Privacy

Do not put Priority client PII or real facility deals into the repo. “Prepared for / by” fields are session-only in the browser.
