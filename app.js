
const NAVY="#1b2440", AZURE="#10A0DF", COST="#d9786b", COST_DEEP="#c2604f", SAVE="#13a06b", SAVE_DEEP="#0c7d52";

const CPP={name:"CPP",pct:0.0595,color:"#3f7fd6"};
const EI ={name:"EI",pct:0.0228,color:"#23b3c4"};
const STAT={name:"Stat Pay",pct:0.0500,color:"#e0a23c"};
const VAC ={name:"Vacation Pay",pct:0.0400,color:"#3fb389"};
const BURDEN_SETS={
  BC:[CPP,EI,{name:"Employer Health Tax",pct:0.0195,color:"#8b7ad6"},STAT,VAC,{name:"WorkSafeBC",pct:0.0460,color:"#d678a6"}],
  AB:[CPP,EI,STAT,VAC,{name:"WCB",pct:0.0313,color:"#d678a6"}],
  SK:[CPP,EI,STAT,{name:"Vacation Pay",pct:0.0577,color:"#3fb389"},{name:"WCB",pct:0.0191,color:"#d678a6"}],
  MB:[CPP,EI,{name:"HE Levy",pct:0.0215,color:"#8b7ad6"},STAT,VAC,{name:"WCB",pct:0.0119,color:"#d678a6"}],
  ON:[CPP,EI,{name:"Employer Health Tax",pct:0.0195,color:"#8b7ad6"},STAT,VAC,{name:"WSIB",pct:0.0210,color:"#d678a6"}],
  QC:[{name:"QPP",pct:0.0630,color:"#3f7fd6"},{name:"EI (QC reduced)",pct:0.0182,color:"#23b3c4"},{name:"QPIP",pct:0.00602,color:"#5a8dd0"},{name:"Health Services Fund",pct:0.0426,color:"#8b7ad6"},{name:"Labour stds levy",pct:0.0006,color:"#9aa3b8"},STAT,VAC,{name:"CNESST",pct:0.0446,color:"#d678a6"}],
  NB:[CPP,EI,STAT,VAC,{name:"WorkSafeNB",pct:0.0458,color:"#d678a6"}],
  NS:[CPP,EI,STAT,VAC,{name:"WCB",pct:0.0610,color:"#d678a6"}],
  PE:[CPP,EI,STAT,VAC,{name:"WCB",pct:0.0341,color:"#d678a6"}],
  NL:[CPP,EI,{name:"HAPSET",pct:0.0200,color:"#8b7ad6"},STAT,VAC,{name:"WorkplaceNL",pct:0.0717,color:"#d678a6"}],
  YT:[CPP,EI,STAT,VAC,{name:"WCHSB",pct:0.0150,color:"#d678a6"}],
  NT:[CPP,EI,STAT,VAC,{name:"WSCC",pct:0.0256,color:"#d678a6"}],
  NU:[CPP,EI,STAT,VAC,{name:"WSCC",pct:0.0256,color:"#d678a6"}]
};
const PROV_META={
  BC:{label:"British Columbia",note:"WorkSafeBC 4.60% (CU 766011, long-term care, 2026). Employer Health Tax 1.95% assumes payroll above $1.5M."},
  AB:{label:"Alberta",note:"WCB 3.13% (Industry 82808, continuing care facilities, 2026). No employer health tax."},
  SK:{label:"Saskatchewan",note:"WCB 1.91% (G22 health authority, hospitals & care homes, 2026). Vacation minimum 5.77% (3 weeks from year one). No employer health tax."},
  MB:{label:"Manitoba",note:"WCB ~1.19% (Health Services 702-02, derived from the 2026 average rate). HE Levy 2.15% assumes payroll above $5M."},
  ON:{label:"Ontario",note:"WSIB 2.10% (Class N2, nursing & residential care facilities, 2026). Employer Health Tax 1.95% (exemption phased out for larger employers)."},
  QC:{label:"Quebec",note:"CNESST 4.46% (unit 59030, residential & long-term care, 2026). QPP 6.30%, reduced EI 1.82%, QPIP 0.602%, labour-standards levy 0.06%. Health Services Fund 4.26% assumes payroll of $7.8M or more."},
  NB:{label:"New Brunswick",note:"WorkSafeNB 4.58% (NAICS 623110, nursing care facilities, 2026). No employer health tax."},
  NS:{label:"Nova Scotia",note:"WCB 6.10% (Nursing Homes 8621, latest published rate book, 2024). No employer health tax."},
  PE:{label:"Prince Edward Island",note:"WCB 3.41% (Nursing Homes 998621, 2026). No employer health tax."},
  NL:{label:"Newfoundland and Labrador",note:"WorkplaceNL 7.17% (Class 8621, homes for nursing care, 2026). HAPSET 2.00% assumes payroll above $2M."},
  YT:{label:"Yukon",note:"WCHSB 1.50% (personal care & health care facilities, 2026). No employer health tax."},
  NT:{label:"Northwest Territories",note:"WSCC ~2.56% (health, welfare & emergency services subclass, 2023 — latest published; confirm current rate). The 2% NWT payroll tax is employee-paid and excluded."},
  NU:{label:"Nunavut",note:"WSCC ~2.56% (health, welfare & emergency services subclass, 2023 — latest published; confirm current rate). The 2% Nunavut payroll tax is employee-paid and excluded."}
};
let province="ON";
function burdenPct(){ return BURDEN_SETS[province].reduce(function(s,b){return s+b.pct;},0); }
function otPremium(){
  if(!otEnabled) return null;
  const wage=num("bWage"), hours=num("bHours");
  const otHours=Math.min(Math.max(num("bOtHours"),0),hours);
  if(hours<=0||otHours<=0) return null;
  const premiumMo=otHours*wage*0.5*(1+burdenPct());
  return {otHours:otHours,premiumMo:premiumMo,perHr:premiumMo/hours};
}

const RATE_DEFAULTS=[
  {role:"PSW 1:1", current:35,  proposed:30,  hours:200},
  {role:"PSW",     current:40,  proposed:35,  hours:200},
  {role:"RPN",     current:70,  proposed:65,  hours:200},
  {role:"RN",      current:115, proposed:100, hours:200},
];
let rates = JSON.parse(JSON.stringify(RATE_DEFAULTS));
let chartMode="12mo";
let chart;
let activeTab="temp";
let otEnabled=false;

const money  = n => "$"+Math.round(n).toLocaleString();
const money2 = n => "$"+n.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});
function fmtK(v){ v=Math.round(v);
  if(v>=10000)  return "$"+(v/1000).toFixed(0)+"k";
  if(v>=1000)   return "$"+(v/1000).toFixed(1)+"k";
  return "$"+v;
}
const num = id => { const v=parseFloat(document.getElementById(id).value); return isNaN(v)?0:v; };
function inflation(){ return num("inflation")/100; }
function esc(s){ return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }

function prefersReducedMotion(){
  return typeof matchMedia==="function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}
function animateNumber(el,to,fmt){
  fmt=fmt||money;
  if(typeof requestAnimationFrame!=="function" || prefersReducedMotion()){el.textContent=fmt(to);el.dataset.cur=to;return;}
  const from=parseFloat(el.dataset.cur||"0");
  if(Math.abs(to-from)<0.5){el.textContent=fmt(to);el.dataset.cur=to;return;}
  const start=performance.now(),dur=600;
  function step(t){
    const p=Math.min((t-start)/dur,1), e=1-Math.pow(1-p,3);
    el.textContent=fmt(from+(to-from)*e);
    if(p<1) requestAnimationFrame(step); else el.dataset.cur=to;
  }
  requestAnimationFrame(step);
}

/* ================= TAB SWITCHING (a11y) ================= */
function setActiveTab(tabId, focusTab){
  activeTab=tabId;
  var tabs=document.querySelectorAll("#tabBar [role=\"tab\"]");
  tabs.forEach(function(b){
    var on=b.dataset.tab===tabId;
    b.classList.toggle("active", on);
    b.setAttribute("aria-selected", on?"true":"false");
    b.tabIndex=on?0:-1;
  });
  document.querySelectorAll(".tabpane").forEach(function(p){
    var on=p.id==="tab-"+tabId;
    p.classList.toggle("active", on);
    if(on) p.removeAttribute("hidden"); else p.setAttribute("hidden","");
  });
  if(focusTab){
    var t=document.querySelector('#tabBar [data-tab="'+tabId+'"]');
    if(t) t.focus();
  }
  if(activeTab==="temp" && chart){ chart.resize(); chart.update(); }
  if(activeTab==="perm"){ renderPerm(); }
}
document.getElementById("tabBar").addEventListener("click",function(e){
  var btn=e.target.closest("[role=\"tab\"]");
  if(!btn) return;
  setActiveTab(btn.dataset.tab, false);
});
document.getElementById("tabBar").addEventListener("keydown",function(e){
  var tabs=[].slice.call(document.querySelectorAll("#tabBar [role=\"tab\"]"));
  var i=tabs.indexOf(document.activeElement);
  if(i<0) return;
  if(e.key==="ArrowRight"||e.key==="ArrowLeft"){
    e.preventDefault();
    var n=e.key==="ArrowRight"?(i+1)%tabs.length:(i-1+tabs.length)%tabs.length;
    setActiveTab(tabs[n].dataset.tab, true);
  } else if(e.key==="Home"){ e.preventDefault(); setActiveTab(tabs[0].dataset.tab, true); }
  else if(e.key==="End"){ e.preventDefault(); setActiveTab(tabs[tabs.length-1].dataset.tab, true); }
});

/* ================= PREPARED FOR/BY AUTO-HIDE ================= */
const prepFields=document.getElementById("prepFields"), prepEdit=document.getElementById("prepEdit");
function maybeCollapsePrep(){
  const f=document.getElementById("facName").value.trim();
  const r=document.getElementById("repName").value.trim();
  if(f||r){ prepFields.classList.add("collapsed"); prepEdit.classList.add("show");
    prepEdit.innerHTML="&#9998; "+esc(f||"Details"); }
}
["facName","repName"].forEach(function(id){
  document.getElementById(id).addEventListener("blur",function(){ setTimeout(maybeCollapsePrep,150); });
  document.getElementById(id).addEventListener("keydown",function(e){ if(e.key==="Enter") e.target.blur(); });
});
prepEdit.addEventListener("click",function(){
  prepFields.classList.remove("collapsed"); prepEdit.classList.remove("show");
  document.getElementById("facName").focus();
});
document.getElementById("facName").addEventListener("input",function(e){
  const v=e.target.value.trim();
  document.getElementById("eyebrowMain").textContent = v ? "Cost Analysis · "+v : "Cost Analysis";
  document.title = v ? "Priority Healthcare — Cost Analysis — "+v : "Priority Healthcare — Cost Analysis Hub";
});

/* ================= PROVINCE (synced across tabs) ================= */
function setProvince(p){
  province=p;
  document.querySelectorAll(".provSelect").forEach(function(s){ s.value=p; });
  updateProvinceText();
  renderBurden(); renderPerm();
}
document.querySelectorAll(".provSelect").forEach(function(s){
  s.addEventListener("change",function(e){ setProvince(e.target.value); });
});
function updateProvinceText(){
  var m=PROV_META[province], parts=BURDEN_SETS[province];
  var names=parts.map(function(p){return p.name;});
  var nameList=names.slice(0,-1).join(", ")+" and "+names[names.length-1];
  var sub=document.getElementById("burdenSub");
  if(sub){
    sub.textContent="When a resident needs a dedicated 1:1, you can put your own PSW/HCA on it, but the wage is only the start. In "+m.label+" the wage also carries "+nameList+". Priority's 1:1 rate is all-in, and it runs below the regular PSW/HCA rate.";
  }
  var fn=document.getElementById("burdenFootnote");
  if(fn){
    fn.innerHTML="Statutory employer burden applied to in-house wages ("+m.label+"): "
      +parts.map(function(p){return p.name+" "+(p.pct*100).toFixed(2)+"%";}).join(" &middot; ")
      +". "+m.note+" Workers' compensation is class- and experience-rated and payroll-tax thresholds vary &mdash; confirm your facility's actual rates. Stat pay 5.00% is a working default. The overtime option applies 1.5&times; to the OT hours entered &mdash; use the hours you actually pay at overtime, since provincial thresholds differ (e.g. Ontario after 44 hrs/week; Alberta after 8 hrs/day or 44 hrs/week).";
  }
}

/* ================= TAB 1: TEMP STAFFING (ported) ================= */
function renderRates(){
  const tb=document.getElementById("rateBody"); tb.innerHTML="";
  rates.forEach((r,i)=>{
    const cm=r.current*r.hours, pm=r.proposed*r.hours, sv=cm-pm;
    const tr=document.createElement("tr");
    tr.innerHTML=
      '<td><input class="cell role" type="text" data-i="'+i+'" data-f="role" value="'+(r.role||"").replace(/"/g,"&quot;")+'"></td>'+
      '<td><input class="cell" type="number" step="0.01" data-i="'+i+'" data-f="current" value="'+r.current+'"></td>'+
      '<td><input class="cell" type="number" step="0.01" data-i="'+i+'" data-f="proposed" value="'+r.proposed+'"></td>'+
      '<td><input class="cell" type="number" step="1" data-i="'+i+'" data-f="hours" value="'+r.hours+'"></td>'+
      '<td class="cur mono">'+money(cm)+'</td>'+
      '<td class="pri mono">'+money(pm)+'</td>'+
      '<td class="sv mono">'+money(sv)+'</td>'+
      '<td class="rm"><button class="rmbtn" data-rm="'+i+'" title="Remove role">&times;</button></td>';
    tb.appendChild(tr);
  });
  tb.querySelectorAll("input.cell").forEach(inp=>{
    inp.addEventListener("input",e=>{
      const f=e.target.dataset.f;
      const val = f==="role" ? e.target.value : (parseFloat(e.target.value)||0);
      rates[+e.target.dataset.i][f]=val;
      refreshRates(false);
    });
  });
  tb.querySelectorAll(".rmbtn").forEach(btn=>{
    btn.addEventListener("click",e=>{
      const i=+e.currentTarget.dataset.rm;
      if(rates.length<=1) return;
      rates.splice(i,1);
      refreshRates(true);
    });
  });
}
function rateTotals(){
  let cur=0,pri=0;
  rates.forEach(r=>{cur+=r.current*r.hours; pri+=r.proposed*r.hours;});
  return {cur,pri,save:cur-pri};
}
function projectYears(n){
  const t=rateTotals();
  const g=inflation();
  const rows=[]; let cumCur=0,cumPri=0,cumSave=0;
  for(let y=1;y<=n;y++){
    const cur=t.cur*12*Math.pow(1+g,y-1);
    const pri=t.pri*12;
    const save=cur-pri;
    cumCur+=cur; cumPri+=pri; cumSave+=save;
    rows.push({y,cur,pri,save,cumCur,cumPri,cumSave});
  }
  return rows;
}
function refreshRates(rerender){
  if(rerender!==false) renderRates();
  else{
    const rows=document.querySelectorAll("#rateBody tr");
    rates.forEach((r,i)=>{
      const tds=rows[i].querySelectorAll("td");
      tds[4].textContent=money(r.current*r.hours);
      tds[5].textContent=money(r.proposed*r.hours);
      tds[6].textContent=money(r.current*r.hours-r.proposed*r.hours);
    });
  }
  const t=rateTotals();
  document.getElementById("ftCur").textContent=money(t.cur);
  document.getElementById("ftPri").textContent=money(t.pri);
  document.getElementById("ftSave").textContent=money(t.save);
  const yrSave=t.save*12, yrCur=t.cur*12, yrPri=t.pri*12;
  animateNumber(document.getElementById("hlNum"),yrSave);
  animateNumber(document.getElementById("figCur"),yrCur);
  animateNumber(document.getElementById("figPri"),yrPri);
  animateNumber(document.getElementById("figSave"),yrSave);
  const pct = t.cur>0 ? (t.save/t.cur*100) : 0;
  document.getElementById("figPct").innerHTML=pct.toFixed(1)+"% lower &middot; "+money(t.save)+" / month";
  document.getElementById("kMo").textContent=money(t.save);
  document.getElementById("kPct").textContent=pct.toFixed(1)+"%";
  const p5=projectYears(5);
  document.getElementById("k3yr").textContent=fmtK(p5[2].cumSave);
  document.getElementById("k5yr").textContent=fmtK(p5[4].cumSave);
  updateChart();
  renderOutlook();
}
function renderOutlook(){
  const rows=projectYears(5);
  const tb=document.getElementById("outlookBody"); tb.innerHTML="";
  rows.forEach(r=>{
    const tr=document.createElement("tr");
    tr.innerHTML='<td>Year '+r.y+'</td>'+
      '<td class="cur mono">'+money(r.cur)+'</td>'+
      '<td class="pri mono">'+money(r.pri)+'</td>'+
      '<td class="sv mono">'+money(r.save)+'</td>'+
      '<td class="sv mono">'+money(r.cumSave)+'</td>';
    tb.appendChild(tr);
  });
  const last=rows[rows.length-1];
  document.getElementById("olCur").textContent=money(last.cumCur);
  document.getElementById("olPri").textContent=money(last.cumPri);
  document.getElementById("olSave").textContent=money(last.cumSave);
  document.getElementById("olCum").textContent=money(last.cumSave);
}
function chartData(){
  const t=rateTotals();
  if(chartMode==="12mo"){
    const labels=[],cur=[],pri=[];
    for(let m=1;m<=12;m++){labels.push("M"+m);cur.push(t.cur*m);pri.push(t.pri*m);}
    return {labels,cur,pri,end:t.save*12,endLabel:"by month 12"};
  }else{
    const n = chartMode==="3yr" ? 3 : 5;
    const rows=projectYears(n);
    const labels=rows.map(r=>"Yr "+r.y), cur=rows.map(r=>r.cumCur), pri=rows.map(r=>r.cumPri);
    return {labels,cur,pri,end:rows[rows.length-1].cumSave,endLabel:"by year "+n};
  }
}
function roundRect(ctx,x,y,w,h,r){
  ctx.beginPath();
  ctx.moveTo(x+r,y);
  ctx.arcTo(x+w,y,x+w,y+h,r);
  ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);
  ctx.arcTo(x,y,x+w,y,r);
  ctx.closePath();
}
const pairSavingPlugin={
  id:"pairSaving",
  afterDatasetsDraw(c){
    try{
      const m0=c.getDatasetMeta(0), m1=c.getDatasetMeta(1);
      if(!m0||!m1||!m0.data.length)return;
      const ctx=c.ctx, ds0=c.data.datasets[0].data, ds1=c.data.datasets[1].data;
      ctx.save();
      ctx.font="700 11px 'IBM Plex Mono', monospace";
      ctx.textAlign="center"; ctx.textBaseline="alphabetic";
      for(let i=0;i<m0.data.length;i++){
        const b0=m0.data[i], b1=m1.data[i];
        if(!b0||!b1)continue;
        const xc=(b0.x+b1.x)/2;
        const topY=Math.min(b0.y,b1.y);
        const save=ds0[i]-ds1[i];
        if(save<=0)continue;
        const txt=fmtK(save);
        const tw=ctx.measureText(txt).width;
        const padX=6, bw=tw+padX*2, bh=17;
        let by=topY-bh-6;
        if(by<c.chartArea.top) by=c.chartArea.top;
        ctx.fillStyle="rgba(19,160,107,.13)";
        roundRect(ctx,xc-bw/2,by,bw,bh,8); ctx.fill();
        ctx.fillStyle=SAVE_DEEP;
        ctx.fillText(txt,xc,by+bh-5);
      }
      ctx.restore();
    }catch(e){}
  }
};
function buildChart(){
  if(typeof Chart==="undefined") return;
  const ctx=document.getElementById("costChart");
  const d=chartData();
  const grad=(c,top,bottom)=>{
    const ch=c.chart, area=ch.chartArea;
    if(!area) return top;
    const g=ch.ctx.createLinearGradient(0,area.top,0,area.bottom);
    g.addColorStop(0,top); g.addColorStop(1,bottom);
    return g;
  };
  chart=new Chart(ctx,{
    type:"bar",
    data:{labels:d.labels,datasets:[
      { label:"Current cost", data:d.cur,
        backgroundColor:c=>grad(c,"#e3958a","#c2604f"),
        hoverBackgroundColor:"#bd5848",
        borderRadius:5, borderSkipped:false, categoryPercentage:0.74, barPercentage:0.92 },
      { label:"Priority cost", data:d.pri,
        backgroundColor:c=>grad(c,"#3bb6ec","#0a85bd"),
        hoverBackgroundColor:"#0a85bd",
        borderRadius:5, borderSkipped:false, categoryPercentage:0.74, barPercentage:0.92 }
    ]},
    options:{
      responsive:true, maintainAspectRatio:false,
      devicePixelRatio:Math.min(3,Math.max(2,(window.devicePixelRatio||1))),
      layout:{padding:{top:30,right:10,left:4,bottom:2}},
      interaction:{mode:"index",intersect:false},
      animation:{duration:700,easing:"easeOutCubic"},
      plugins:{
        legend:{display:false},
        tooltip:{
          backgroundColor:"#fff", borderColor:"#e7eaf1", borderWidth:1, padding:13, cornerRadius:9,
          titleColor:NAVY, bodyColor:"#5e6678", titleFont:{family:"Archivo",weight:"700",size:13},
          bodyFont:{family:"IBM Plex Mono",size:12.5}, bodySpacing:6, displayColors:true, boxWidth:9, boxHeight:9, boxPadding:5,
          callbacks:{
            label:function(c){return "  "+c.dataset.label+":  "+money(c.parsed.y);},
            afterBody:function(items){
              if(items.length<2)return"";
              const a=items.find(function(i){return i.dataset.label==="Current cost";});
              const b=items.find(function(i){return i.dataset.label==="Priority cost";});
              if(!a||!b)return"";
              return "\n  Saved so far:  "+money(a.parsed.y-b.parsed.y);
            }
          }
        }
      },
      scales:{
        y:{grace:"8%",grid:{color:"#eef0f5",drawTicks:false},border:{display:false},
           ticks:{color:"#828a9c",font:{family:"IBM Plex Mono",size:10.5},padding:10,
             callback:function(v){return v>=1000 ? "$"+(v/1000).toFixed(0)+"k" : "$"+v;}}},
        x:{grid:{display:false},border:{color:"#d6dbe6"},
           ticks:{color:"#828a9c",font:{family:"IBM Plex Mono",size:11},maxRotation:0,autoSkip:false}}
      }
    },
    plugins:[pairSavingPlugin]
  });
}
function updateChart(){
  const d=chartData();
  const note=document.getElementById("inflNote");
  const g=inflation();
  animateNumber(document.getElementById("periodSaved"),d.end);
  document.getElementById("periodLabel").textContent=d.endLabel;
  if(chartMode==="12mo"){
    note.innerHTML='<span class="tagk">Year 1</span> Monthly accumulation at your current mix. Switch to 3 or 5 years to see the rate-protection effect.';
  }else{
    note.innerHTML='<span class="tagk">Rate protected</span> Current cost grows '+(g*100).toFixed(1)+'% per year; Priority cost held flat for the term, so the gap widens over time.';
  }
  if(!chart)return;
  chart.data.labels=d.labels;
  chart.data.datasets[0].data=d.cur;
  chart.data.datasets[1].data=d.pri;
  chart.update();
}
function renderBurden(){
  const wage =num("bWage"), rate=num("bRate"), hours=num("bHours");
  const parts=[{name:"Base wage",amt:wage,color:NAVY}]
    .concat(BURDEN_SETS[province].map(function(b){return {name:b.name,amt:wage*b.pct,color:b.color};}));
  const ot=otPremium();
  if(ot) parts.push({name:"Overtime premium ("+ot.otHours+" hrs at 1.5×)",amt:ot.perHr,color:COST_DEEP});
  const otNote=document.getElementById("otMoNote");
  if(otNote) otNote.textContent = ot ? "≈ "+money(ot.premiumMo)+" extra per month in OT premium, burden included" : "";
  const loaded=parts.reduce(function(s,p){return s+p.amt;},0);
  const maxV=Math.max(loaded,rate)||1;
  document.getElementById("inTot").textContent=money2(loaded);
  document.getElementById("priTot").textContent=money2(rate);
  const inStack=document.getElementById("inStack");
  inStack.style.height=(loaded/maxV*100)+"%";
  inStack.innerHTML=parts.map(function(p){
    return '<div class="seg-b" style="height:'+(loaded>0?p.amt/loaded*100:0)+'%;background:'+p.color+'" title="'+p.name+': '+money2(p.amt)+'"></div>';
  }).join("");
  const priStack=document.getElementById("priStack");
  priStack.style.height=(rate/maxV*100)+"%";
  priStack.innerHTML='<div class="seg-b" style="height:100%;background:linear-gradient(180deg,'+AZURE+',#0c8fc7)"></div>';
  const perHr=loaded-rate, perMo=perHr*hours, perYr=perMo*12, cheaper=perHr>=0;
  document.getElementById("vHr").textContent=(cheaper?"":"−")+money2(Math.abs(perHr));
  document.getElementById("vHr").style.color=cheaper?SAVE_DEEP:COST_DEEP;
  document.getElementById("vMo").textContent=money(perMo);
  document.getElementById("vYr").textContent=money(perYr);
  document.querySelectorAll("#tab-temp .v-sub .n").forEach(function(n){n.style.color=cheaper?SAVE_DEEP:COST_DEEP;});
  const pct=loaded>0?Math.abs(perHr)/loaded*100:0;
  const pill=document.getElementById("vPct");
  pill.textContent=pct.toFixed(0)+(cheaper?"% cheaper":"% more");
  pill.style.background=cheaper?SAVE:COST_DEEP;
  const lg=document.getElementById("burdenLegend");
  lg.innerHTML=parts.map(function(p){
    return '<div class="l2"><div class="nm"><i style="background:'+p.color+'"></i>'+p.name+'</div><div class="amt mono">'+money2(p.amt)+'</div></div>';
  }).join("")
  + '<div class="l2 total"><div class="nm">Loaded in-house cost</div><div class="amt mono">'+money2(loaded)+'</div></div>';
}
document.getElementById("seg").addEventListener("click",function(e){
  if(e.target.tagName!=="BUTTON")return;
  document.querySelectorAll("#seg button").forEach(function(b){b.classList.remove("active");b.setAttribute("aria-pressed","false");});
  e.target.classList.add("active");
  e.target.setAttribute("aria-pressed","true");
  chartMode=e.target.dataset.mode;
  updateChart();
});
document.getElementById("resetRates").addEventListener("click",function(){
  rates=JSON.parse(JSON.stringify(RATE_DEFAULTS));
  refreshRates(true);
});
document.getElementById("addRow").addEventListener("click",function(){
  rates.push({role:"New role", current:0, proposed:0, hours:200});
  refreshRates(true);
});
document.getElementById("inflation").addEventListener("input",function(){updateChart();renderOutlook();
  const p5=projectYears(5);
  document.getElementById("k3yr").textContent=fmtK(p5[2].cumSave);
  document.getElementById("k5yr").textContent=fmtK(p5[4].cumSave);
});
["bWage","bRate","bHours","bOtHours"].forEach(function(id){document.getElementById(id).addEventListener("input",renderBurden);});
document.getElementById("otSeg").addEventListener("click",function(e){
  if(e.target.tagName!=="BUTTON")return;
  document.querySelectorAll("#otSeg button").forEach(function(b){b.classList.remove("active");b.setAttribute("aria-pressed","false");});
  e.target.classList.add("active");
  e.target.setAttribute("aria-pressed","true");
  otEnabled=e.target.dataset.ot==="on";
  document.getElementById("otHoursWrap").style.display = otEnabled ? "" : "none";
  renderBurden();
});

/* ================= TAB 2: PERMANENT PLACEMENT ================= */
const ROLE_DEFAULTS={
  hca :{label:"HCA / PSW",              pct:15, salary:48000},
  rpn :{label:"RPN",                    pct:18, salary:65000},
  rn  :{label:"RN",                     pct:20, salary:85000},
  lead:{label:"Leadership / Management",pct:25, salary:100000}
};
let pmBase="inhouse";
document.getElementById("pmRole").addEventListener("change",function(e){
  const d=ROLE_DEFAULTS[e.target.value];
  document.getElementById("pmFeePct").value=d.pct;
  document.getElementById("pmSalary").value=d.salary;
  renderPerm();
});
document.getElementById("pmBaseSeg").addEventListener("click",function(e){
  if(e.target.tagName!=="BUTTON")return;
  document.querySelectorAll("#pmBaseSeg button").forEach(function(b){b.classList.remove("active");b.setAttribute("aria-pressed","false");});
  e.target.classList.add("active");
  e.target.setAttribute("aria-pressed","true");
  pmBase=e.target.dataset.base;
  document.getElementById("pmInhouseInputs").style.display = pmBase==="inhouse" ? "" : "none";
  document.getElementById("pmTempInputs").style.display   = pmBase==="temp" ? "" : "none";
  renderPerm();
});
["pmSalary","pmFeePct","pmGuarantee","pmAds","pmHrHours","pmHrRate","pmMgrHours","pmMgrRate","pmVacCost","pmVacMonths","pmTempRate","pmTempHours"]
  .forEach(function(id){document.getElementById(id).addEventListener("input",renderPerm);});

function permCalc(){
  const salary=num("pmSalary"), pct=num("pmFeePct")/100, guar=num("pmGuarantee");
  const fee=salary*pct;
  const inParts=[
    {name:"Job advertising",     amt:num("pmAds"),                       color:"#3f7fd6"},
    {name:"HR / recruiter time", amt:num("pmHrHours")*num("pmHrRate"),   color:"#23b3c4"},
    {name:"Hiring-manager time", amt:num("pmMgrHours")*num("pmMgrRate"), color:"#e0a23c"},
    {name:"Vacancy cover cost",  amt:num("pmVacCost")*num("pmVacMonths"),color:"#d678a6"}
  ];
  const inTotal=inParts.reduce(function(s,p){return s+p.amt;},0);
  const b=burdenPct();
  const tempAnnual=num("pmTempRate")*num("pmTempHours")*52;
  const permParts=[
    {name:"First-year salary",        amt:salary,    color:NAVY},
    {name:"Employer burden ("+(b*100).toFixed(1)+"%)", amt:salary*b, color:"#8b7ad6"},
    {name:"Priority placement fee",   amt:fee,       color:AZURE}
  ];
  const permAnnual=salary*(1+b)+fee;
  return {salary,pct,guar,fee,inParts,inTotal,tempAnnual,permParts,permAnnual,b};
}
function setStack(elId,parts,total,maxV){
  const el=document.getElementById(elId);
  el.style.height=(maxV>0?total/maxV*100:0)+"%";
  el.innerHTML=parts.map(function(p){
    return '<div class="seg-b" style="height:'+(total>0?p.amt/total*100:0)+'%;background:'+p.color+'" title="'+p.name+': '+money(p.amt)+'"></div>';
  }).join("");
}
function renderPerm(){
  const c=permCalc();
  const roleLbl=ROLE_DEFAULTS[document.getElementById("pmRole").value].label;
  let aTotal,bTotal,aParts,bParts,aCapMain,aCapSub,bCapMain,bCapSub,saveLbl,hl;
  if(pmBase==="inhouse"){
    aTotal=c.inTotal; aParts=c.inParts;
    bTotal=c.fee; bParts=[{name:"Priority placement fee",amt:c.fee,color:AZURE}];
    aCapMain="Hiring in-house"; aCapSub="ads + time + vacancy";
    bCapMain="Priority placement"; bCapSub="one-time fee, all-in";
    saveLbl="kept vs hiring in-house";
    document.getElementById("pmVsLabel").textContent="hiring it yourself";
    document.getElementById("pmSub").textContent="Every input is editable. The in-house side counts what a vacancy really costs: advertising, HR and manager hours, and the cover cost while the seat is empty.";
    document.getElementById("pmCardAk").textContent="Your in-house cost to hire";
    document.getElementById("pmCardAn").textContent="Ads + HR time + manager time + vacancy";
    document.getElementById("pmCardBk").textContent="Priority placement fee";
    document.getElementById("pmCardBn").textContent="One-time, "+c.guar+"-day guarantee included";
    hl="One placement fee replaces <b>"+money(Math.max(c.inTotal,0))+"</b> of hiring cost and risk.";
  }else{
    aTotal=c.tempAnnual; aParts=[{name:"12 months of agency temp cover",amt:c.tempAnnual,color:COST_DEEP}];
    bTotal=c.permAnnual; bParts=c.permParts;
    aCapMain="Staying on temps"; aCapSub="12 months at current bill rate";
    bCapMain="Perm hire via Priority"; bCapSub="salary + burden + fee, year 1";
    saveLbl="kept in year 1 vs staying on temps";
    document.getElementById("pmVsLabel").textContent="staying on agency temps";
    document.getElementById("pmSub").textContent="Every input is editable. Compares 12 months of agency temp coverage against converting the seat to a permanent hire placed by Priority: salary, employer burden, and the one-time placement fee.";
    document.getElementById("pmCardAk").textContent="12 months on agency temps";
    document.getElementById("pmCardAn").textContent="Bill rate × hours × 52 weeks";
    document.getElementById("pmCardBk").textContent="Perm hire via Priority, year 1";
    document.getElementById("pmCardBn").textContent="Salary + burden + one-time fee";
    hl="Converting this seat to permanent keeps <b>"+money(Math.max(c.tempAnnual-c.permAnnual,0))+"</b> in year one.";
  }
  const diff=aTotal-bTotal, cheaper=diff>=0;
  const maxV=Math.max(aTotal,bTotal)||1;
  document.getElementById("pmHeadline").innerHTML=hl;
  animateNumber(document.getElementById("pmCardA"),aTotal);
  animateNumber(document.getElementById("pmCardB"),bTotal);
  animateNumber(document.getElementById("pmCardC"),Math.abs(diff));
  document.getElementById("pmCardCn").textContent=(aTotal>0?Math.abs(diff/aTotal*100).toFixed(0):"0")+"% "+(cheaper?"lower":"higher")+" with Priority";
  document.getElementById("pmInTot").textContent=money(aTotal);
  document.getElementById("pmPriTot").textContent=money(bTotal);
  document.querySelector("#pmInCap").innerHTML=aCapMain+"<small>"+aCapSub+"</small>";
  document.querySelector("#pmPriCap").innerHTML=bCapMain+"<small>"+bCapSub+"</small>";
  setStack("pmInStack",aParts,aTotal,maxV);
  setStack("pmPriStack",bParts,bTotal,maxV);
  document.getElementById("pmVMain").textContent=(cheaper?"":"−")+money(Math.abs(diff));
  document.getElementById("pmVMain").style.color=cheaper?SAVE_DEEP:COST_DEEP;
  document.getElementById("pmVLbl").textContent=saveLbl;
  const pill=document.getElementById("pmVPct");
  pill.textContent=(aTotal>0?Math.abs(diff/aTotal*100).toFixed(0):"0")+(cheaper?"% lower":"% higher");
  pill.style.background=cheaper?SAVE:COST_DEEP;
  document.getElementById("pmS1").textContent=money(c.fee);
  document.getElementById("pmS2").textContent=(c.pct*100).toFixed(1)+"%";
  document.getElementById("pmKFee").textContent=(c.pct*100).toFixed(1)+"%";
  document.getElementById("pmKGuar").textContent=c.guar+" days";
  document.getElementById("pmKRepl").textContent=money(c.fee);
  document.getElementById("pmKVac").textContent=Math.round(num("pmVacMonths")*30);
  const lg=document.getElementById("pmLegend");
  lg.innerHTML=aParts.map(function(p){
    return '<div class="l2"><div class="nm"><i style="background:'+p.color+'"></i>'+p.name+'</div><div class="amt mono">'+money(p.amt)+'</div></div>';
  }).join("")
  + '<div class="l2 total"><div class="nm">'+aCapMain+' total</div><div class="amt mono">'+money(aTotal)+'</div></div>';
}

/* ================= PDF REPORT ================= */
function prepName(){ return document.getElementById("facName").value.trim(); }
function repName(){ return document.getElementById("repName").value.trim(); }
function todayStr(){ return new Date().toLocaleDateString("en-CA",{year:"numeric",month:"long",day:"numeric"}); }
function rpFig(k,v,n,hl){ return '<div class="rp-fig'+(hl?" hl":"")+'"><div class="k">'+k+'</div><div class="v mono">'+v+'</div>'+(n?'<div class="n2">'+n+'</div>':"")+'</div>'; }
function rpLi(html){ return '<li contenteditable="true">'+html+'<button class="rmx" contenteditable="false" title="Remove">&times;</button></li>'; }

function reportInsights(){
  const out=[];
  if(activeTab==="temp"){
    const t=rateTotals(), p5=projectYears(5), pct=t.cur>0?t.save/t.cur*100:0;
    out.push("At the staffing mix reviewed, Priority lowers annual agency spend by <b>"+money(t.save*12)+"</b> ("+pct.toFixed(1)+"% reduction, "+money(t.save)+" per month).");
    out.push("With Priority's rate held for the term while in-house costs rise "+(inflation()*100).toFixed(1)+"% per year, cumulative savings reach <b>"+money(p5[2].cumSave)+"</b> by year 3 and <b>"+money(p5[4].cumSave)+"</b> by year 5.");
    const wage=num("bWage"), rate=num("bRate"), ot=otPremium(), loaded=wage*(1+burdenPct())+(ot?ot.perHr:0);
    if(loaded>rate) out.push("For 1:1 coverage, Priority's all-in rate of "+money2(rate)+" runs <b>"+money2(loaded-rate)+" per hour below</b> your true loaded in-house cost of "+money2(loaded)+" ("+PROV_META[province].label+" statutory burden"+(ot?" and "+ot.otHours+" monthly overtime hours at 1.5×":"")+" included).");
  }else if(activeTab==="perm"){
    const c=permCalc();
    if(pmBase==="inhouse"){
      out.push("Hiring in-house costs an estimated <b>"+money(c.inTotal)+"</b> per hire once advertising, HR and manager time, and vacancy cover are counted, against Priority's one-time fee of <b>"+money(c.fee)+"</b>.");
    }else{
      out.push("Twelve months of agency temp coverage costs <b>"+money(c.tempAnnual)+"</b>; converting the seat to a permanent hire via Priority costs <b>"+money(c.permAnnual)+"</b> in year one, salary, burden and fee included.");
    }
    out.push("The placement includes a <b>"+c.guar+"-day free replacement guarantee</b>, protecting the full fee value of "+money(c.fee)+" if the hire does not work out.");
    out.push("Fee modelled at <b>"+(c.pct*100).toFixed(1)+"% of first-year salary</b> ("+money(c.salary)+"); to be confirmed in the service agreement.");
  }
  return out;
}
function reportTables(){
  let html="";
  if(activeTab==="temp"){
    const t=rateTotals();
    html+='<div class="rp-sec"><h3>Rate comparison</h3><div class="rp-table"><table><thead><tr><th>Designation</th><th>Current $/hr</th><th>Priority $/hr</th><th>Hrs/mo</th><th>Saving $/mo</th></tr></thead><tbody>';
    rates.forEach(function(r){
      html+='<tr><td>'+esc(r.role)+'</td><td class="mono">'+money2(r.current)+'</td><td class="pri mono">'+money2(r.proposed)+'</td><td class="mono">'+r.hours+'</td><td class="sv mono">'+money((r.current-r.proposed)*r.hours)+'</td></tr>';
    });
    html+='</tbody><tfoot><tr><td>Total</td><td></td><td></td><td></td><td class="sv mono">'+money(t.save)+'</td></tr></tfoot></table></div></div>';
    if(chart){ try{ html+='<div class="rp-sec"><h3>Cumulative cost comparison</h3><div class="rp-chart"><img src="'+chart.toBase64Image()+'" alt="Cost chart"></div></div>'; }catch(e){} }
    const p5=projectYears(5);
    html+='<div class="rp-sec"><h3>Five-year projection, Priority rate locked</h3><div class="rp-table"><table><thead><tr><th>Year</th><th>Current spend</th><th>Priority spend</th><th>Annual saving</th><th>Cumulative</th></tr></thead><tbody>';
    p5.forEach(function(r){ html+='<tr><td>Year '+r.y+'</td><td class="cur mono">'+money(r.cur)+'</td><td class="pri mono">'+money(r.pri)+'</td><td class="sv mono">'+money(r.save)+'</td><td class="sv mono">'+money(r.cumSave)+'</td></tr>'; });
    html+='</tbody></table></div></div>';
  }else if(activeTab==="perm"){
    const c=permCalc();
    const roleLbl=ROLE_DEFAULTS[document.getElementById("pmRole").value].label;
    html+='<div class="rp-sec"><h3>Placement basis</h3><div class="rp-table"><table><tbody>';
    html+='<tr><td>Role</td><td class="mono">'+esc(roleLbl)+'</td></tr>';
    html+='<tr><td>First-year salary</td><td class="mono">'+money(c.salary)+'</td></tr>';
    html+='<tr><td>Placement fee ('+(c.pct*100).toFixed(1)+'% of salary)</td><td class="pri mono">'+money(c.fee)+'</td></tr>';
    html+='<tr><td>Replacement guarantee</td><td class="mono">'+c.guar+' days</td></tr>';
    html+='</tbody></table></div></div>';
    if(pmBase==="inhouse"){
      html+='<div class="rp-sec"><h3>Your in-house cost to hire</h3><div class="rp-table"><table><tbody>';
      c.inParts.forEach(function(p){ html+='<tr><td>'+p.name+'</td><td class="mono">'+money(p.amt)+'</td></tr>'; });
      html+='<tr><td><b>Total in-house cost</b></td><td class="cur mono"><b>'+money(c.inTotal)+'</b></td></tr></tbody></table></div></div>';
    }else{
      html+='<div class="rp-sec"><h3>Year-one comparison</h3><div class="rp-table"><table><tbody>';
      html+='<tr><td>12 months of agency temp cover</td><td class="cur mono">'+money(c.tempAnnual)+'</td></tr>';
      c.permParts.forEach(function(p){ html+='<tr><td>'+p.name+'</td><td class="mono">'+money(p.amt)+'</td></tr>'; });
      html+='<tr><td><b>Perm hire via Priority, year 1</b></td><td class="pri mono"><b>'+money(c.permAnnual)+'</b></td></tr></tbody></table></div></div>';
    }
  }
  return html;
}
function openReport(){
  document.getElementById("rpLogo").src=document.getElementById("logo").src;
  const fac=prepName(), rep=repName();
  document.getElementById("rpMeta").innerHTML=
    (fac?'Prepared for<br><b>'+esc(fac)+'</b><br>':'')+
    (rep?'Prepared by '+esc(rep)+'<br>':'')+todayStr();
  let eyebrow,headline,figs;
  if(activeTab==="temp"){
    const t=rateTotals(), pct=t.cur>0?t.save/t.cur*100:0, p5=projectYears(5);
    eyebrow="Cost Analysis Report — Temp Staffing";
    headline="Priority Healthcare lowers "+(fac||"your facility")+"'s staffing spend by "+money(t.save*12)+" a year.";
    figs=rpFig("Current annual spend",money(t.cur*12))+
         rpFig("With Priority",money(t.pri*12))+
         rpFig("You keep — Year 1",money(t.save*12),pct.toFixed(1)+"% lower · "+money(t.save)+" / month",true)+
         rpFig("Saving / month",money(t.save))+
         rpFig("3-year cumulative",money(p5[2].cumSave))+
         rpFig("5-year cumulative",money(p5[4].cumSave),"Priority rate locked",true);
  }else if(activeTab==="perm"){
    const c=permCalc();
    eyebrow="Cost Analysis Report — Permanent Placement";
    if(pmBase==="inhouse"){
      headline="One placement fee replaces "+money(c.inTotal)+" of hiring cost and risk.";
      figs=rpFig("In-house cost to hire",money(c.inTotal))+
           rpFig("Priority placement fee",money(c.fee))+
           rpFig("You keep",money(c.inTotal-c.fee),(c.inTotal>0?((c.inTotal-c.fee)/c.inTotal*100).toFixed(0):"0")+"% lower per hire",true);
    }else{
      headline="Converting this seat to permanent keeps "+money(c.tempAnnual-c.permAnnual)+" in year one.";
      figs=rpFig("12 months on temps",money(c.tempAnnual))+
           rpFig("Perm via Priority, year 1",money(c.permAnnual))+
           rpFig("You keep — Year 1",money(c.tempAnnual-c.permAnnual),"",true);
    }
  }
  document.getElementById("rpEyebrow").textContent=eyebrow;
  document.getElementById("rpHeadline").textContent=headline;
  let body='<div class="rp-sec"><h3>Key figures</h3><div class="rp-figs">'+figs+'</div></div>';
  body+=reportTables();
  body+='<div class="rp-sec"><h3>Insights from our discussion</h3><div class="rp-insights"><ul id="rpInsightList">'+
    reportInsights().map(rpLi).join("")+'</ul></div>'+
    '<div class="rp-notes" id="rpNotes" contenteditable="true" data-ph="Add notes specific to this meeting — priorities raised, units affected, agreed next steps…"></div>'+
    '<div class="rp-edit-hint">Click any insight to edit it, &times; to remove it, and type meeting notes above. Edits appear in the printed PDF.</div></div>';
  document.getElementById("rpBody").innerHTML=body;
  document.getElementById("rpBody").querySelectorAll(".rmx").forEach(function(b){
    b.addEventListener("click",function(){ b.parentElement.remove(); });
  });
  document.getElementById("rpFoot").innerHTML=
    '<b>Priority Healthcare Staffing Solutions Inc.</b> &middot; Prepared '+todayStr()+(rep?' by '+esc(rep):'')+'.<br>'+
    document.getElementById("burdenFootnote").innerHTML+'<br>'+
    'Figures reflect the inputs entered during the meeting and are illustrative, not contracted pricing. Placement-fee tiers are confirmed in the service agreement.';
  document.body.classList.add("report-open");
  window.scrollTo(0,0);
}
document.getElementById("printBtn").addEventListener("click",openReport);
document.getElementById("rpBack").addEventListener("click",function(){ document.body.classList.remove("report-open"); });
document.getElementById("rpPrint").addEventListener("click",function(){ window.print(); });

/* ================= EMAIL IMAGE EXPORT ================= */
async function exportImage(kind){
  try{ await Promise.all([
    document.fonts.load("800 84px Archivo"),document.fonts.load("700 28px Archivo"),
    document.fonts.load("700 16px Archivo"),document.fonts.load("600 22px Archivo"),
    document.fonts.load("500 19px Archivo"),document.fonts.load("600 44px 'IBM Plex Mono'"),
    document.fonts.load("500 22px 'IBM Plex Mono'"),document.fonts.load("600 80px 'IBM Plex Mono'"),
    document.fonts.load("600 13px 'IBM Plex Mono'")
  ]); }catch(e){}
  const W=1200,H=675,S=2;
  const cv=document.createElement("canvas"); cv.width=W*S; cv.height=H*S;
  const x=cv.getContext("2d"); x.scale(S,S);
  x.fillStyle="#ffffff"; x.fillRect(0,0,W,H);
  const g=x.createLinearGradient(0,0,W,0); g.addColorStop(0,NAVY); g.addColorStop(1,AZURE);
  x.fillStyle=g; x.fillRect(0,0,W,8);
  const logo=document.getElementById("logo");
  if(logo&&logo.naturalWidth){ const lh=54; const lw=logo.naturalWidth/logo.naturalHeight*lh; x.drawImage(logo,56,38,lw,lh); }
  const fac=prepName();
  x.textAlign="right";
  if(fac){ x.fillStyle=NAVY; x.font="700 19px Archivo"; x.fillText(fac,W-56,62); x.fillStyle="#828a9c"; x.font="500 13px Archivo"; x.fillText(todayStr(),W-56,86); }
  else { x.fillStyle="#828a9c"; x.font="500 13px Archivo"; x.fillText(todayStr(),W-56,68); }
  x.strokeStyle="#e7eaf1"; x.lineWidth=1; x.beginPath(); x.moveTo(56,122); x.lineTo(W-56,122); x.stroke();
  x.textAlign="left";
  function chip(cx,cy,cw,k,v,vc){
    x.fillStyle="#fcfdfe"; roundRect(x,cx,cy,cw,92,12); x.fill();
    x.strokeStyle="#e7eaf1"; x.stroke();
    x.fillStyle="#828a9c"; x.font="600 11.5px Archivo";
    x.fillText(k.toUpperCase(),cx+20,cy+30);
    x.fillStyle=vc||NAVY; x.font="600 29px 'IBM Plex Mono'";
    x.fillText(v,cx+20,cy+68);
  }
  function vbar(bx,byBase,bw,bh,fill){ x.fillStyle=fill; roundRect(x,bx,byBase-bh,bw,bh,4); x.fill(); }
  const chartTop=170,chartBase=420,chartX=640,chartW=W-56-chartX;
  if(kind==="temp"){
    const t=rateTotals(), pct=t.cur>0?t.save/t.cur*100:0, p5=projectYears(5);
    x.fillStyle="#0a85bd"; x.font="700 12px Archivo";
    x.fillText("C O S T   A N A L Y S I S   S U M M A R Y",56,162);
    x.fillStyle="#828a9c"; x.font="600 13px Archivo"; x.fillText("YOU KEEP — YEAR 1",56,212);
    x.fillStyle=SAVE_DEEP; x.font="600 76px 'IBM Plex Mono'";
    x.fillText(money(t.save*12),52,292);
    x.fillStyle="#5e6678"; x.font="500 18px Archivo";
    x.fillText(pct.toFixed(1)+"% lower than current spend",56,332);
    x.fillText(money(t.save)+" kept every month, same coverage",56,360);
    x.fillStyle=SAVE; roundRect(x,56,388,12,12,4); x.fill();
    x.fillStyle="#5e6678"; x.font="500 14px Archivo";
    x.fillText("Priority rate locked for the term — "+fmtK(p5[4].cumSave)+" kept over 5 years",78,399);
    // grouped bar chart: monthly cost by role
    x.fillStyle="#828a9c"; x.font="600 11.5px Archivo"; x.fillText("MONTHLY COST BY ROLE",chartX,162);
    x.fillStyle=COST_DEEP; roundRect(x,chartX+200,152,10,10,3); x.fill();
    x.fillStyle="#5e6678"; x.font="500 12px Archivo"; x.fillText("Current",chartX+216,162);
    x.fillStyle="#0a85bd"; roundRect(x,chartX+280,152,10,10,3); x.fill();
    x.fillStyle="#5e6678"; x.fillText("Priority",chartX+296,162);
    const show=rates.slice(0,4);
    const maxV=Math.max.apply(null,show.map(function(r){return r.current*r.hours;}))||1;
    const groupW=chartW/show.length, bw=Math.min(44,groupW*0.26);
    x.strokeStyle="#e7eaf1"; x.beginPath(); x.moveTo(chartX,chartBase+0.5); x.lineTo(chartX+chartW,chartBase+0.5); x.stroke();
    show.forEach(function(r,i){
      const gx=chartX+i*groupW+groupW/2;
      const hc=(r.current*r.hours)/maxV*(chartBase-chartTop-26);
      const hp=(r.proposed*r.hours)/maxV*(chartBase-chartTop-26);
      vbar(gx-bw-3,chartBase,bw,hc,"#c2604f");
      vbar(gx+3,chartBase,bw,hp,"#0a85bd");
      const sv=(r.current-r.proposed)*r.hours;
      if(sv>0){ x.fillStyle=SAVE_DEEP; x.font="600 12px 'IBM Plex Mono'"; x.textAlign="center";
        x.fillText("−"+fmtK(sv),gx,chartBase-Math.max(hc,hp)-10); }
      x.fillStyle=NAVY; x.font="700 13px Archivo"; x.textAlign="center";
      x.fillText(String(r.role).slice(0,14),gx,chartBase+22);
      x.fillStyle="#828a9c"; x.font="500 11px 'IBM Plex Mono'";
      x.fillText(money2(r.current)+" → "+money2(r.proposed),gx,chartBase+40);
      x.textAlign="left";
    });
    chip(56,492,340,"Current annual",money(t.cur*12),COST_DEEP);
    chip(56+356,492,340,"With Priority",money(t.pri*12),"#0a85bd");
    chip(56+712,492,340,"5-yr cumulative, rate locked",money(p5[4].cumSave),SAVE_DEEP);
  }else{
    const wage=num("bWage"), rate=num("bRate"), hours=num("bHours");
    const parts=[{name:"Base wage",amt:wage,color:NAVY}]
      .concat(BURDEN_SETS[province].map(function(b){return {name:b.name,amt:wage*b.pct,color:b.color};}));
    const ot=otPremium();
    if(ot) parts.push({name:"Overtime premium",amt:ot.perHr,color:COST_DEEP});
    const loaded=parts.reduce(function(s2,p){return s2+p.amt;},0);
    const perHr=loaded-rate;
    x.fillStyle="#0a85bd"; x.font="700 12px Archivo";
    x.fillText("1 : 1   P S W  /  H C A   —   T R U E   C O S T   S U M M A R Y",56,162);
    x.fillStyle="#828a9c"; x.font="600 13px Archivo"; x.fillText("SAVED PER 1:1 HOUR VS IN-HOUSE",56,212);
    x.fillStyle=perHr>=0?SAVE_DEEP:COST_DEEP; x.font="600 76px 'IBM Plex Mono'";
    x.fillText((perHr>=0?"":"−")+money2(Math.abs(perHr)),52,292);
    x.fillStyle="#5e6678"; x.font="500 18px Archivo";
    x.fillText("Your loaded cost "+money2(loaded)+" vs Priority all-in "+money2(rate),56,332);
    x.fillText((loaded>0?Math.abs(perHr)/loaded*100:0).toFixed(0)+"% "+(perHr>=0?"cheaper":"more")+", "+PROV_META[province].label+" statutory burden"+(ot?" + "+ot.otHours+" OT hrs/mo at 1.5×":"")+" included",56,360);
    // stacked bar chart
    x.fillStyle="#828a9c"; x.font="600 11.5px Archivo"; x.fillText("TRUE HOURLY COST — SIDE BY SIDE",chartX,162);
    const maxV2=Math.max(loaded,rate)||1, bw2=96;
    const b1x=chartX+70, b2x=chartX+300;
    const hTot=(chartBase-chartTop-30);
    let yAcc=chartBase;
    parts.forEach(function(p){
      const hh=p.amt/maxV2*hTot;
      x.fillStyle=p.color; x.fillRect(b1x,yAcc-hh,bw2,hh);
      yAcc-=hh;
    });
    x.strokeStyle="#fff"; x.lineWidth=1;
    const hp2=rate/maxV2*hTot;
    const gpr=x.createLinearGradient(0,chartBase-hp2,0,chartBase); gpr.addColorStop(0,"#37b6ec"); gpr.addColorStop(1,"#0a85bd");
    x.fillStyle=gpr; roundRect(x,b2x,chartBase-hp2,bw2,hp2,5); x.fill();
    x.textAlign="center";
    x.fillStyle=NAVY; x.font="600 19px 'IBM Plex Mono'";
    x.fillText(money2(loaded),b1x+bw2/2,chartBase-(loaded/maxV2*hTot)-12);
    x.fillStyle="#0a85bd"; x.fillText(money2(rate),b2x+bw2/2,chartBase-hp2-12);
    x.strokeStyle="#e7eaf1"; x.beginPath(); x.moveTo(chartX,chartBase+0.5); x.lineTo(chartX+chartW,chartBase+0.5); x.stroke();
    x.fillStyle=NAVY; x.font="700 13px Archivo";
    x.fillText("Your staff",b1x+bw2/2,chartBase+22);
    x.fillText("Priority 1:1",b2x+bw2/2,chartBase+22);
    x.fillStyle="#828a9c"; x.font="500 11px Archivo";
    x.fillText("wage + employer burden"+(ot?" + OT premium":""),b1x+bw2/2,chartBase+40);
    x.fillText("all-in, no burden",b2x+bw2/2,chartBase+40);
    x.textAlign="left";
    chip(56,492,340,"Your wage + burden"+(ot?" + OT":"")+" /hr",money2(loaded),COST_DEEP);
    chip(56+356,492,340,"Priority 1:1 all-in /hr",money2(rate),"#0a85bd");
    chip(56+712,492,340,"Saved per year, "+hours+" hrs/mo",money(perHr*hours*12),SAVE_DEEP);
  }
  x.strokeStyle="#e7eaf1"; x.beginPath(); x.moveTo(56,H-58); x.lineTo(W-56,H-58); x.stroke();
  x.fillStyle="#828a9c"; x.font="500 12px Archivo";
  x.fillText("Priority Healthcare Staffing Solutions Inc.  ·  figures based on rates entered "+todayStr()+"  ·  illustrative, not contracted pricing",56,H-32);
  cv.toBlob(function(blob){
    const a=document.createElement("a");
    a.href=URL.createObjectURL(blob);
    a.download=(fac?fac.replace(/[^\w\- ]+/g,"").trim().replace(/\s+/g,"-")+"-":"")+"Priority-"+(kind==="temp"?"Cost-Summary":"1to1-Summary")+".png";
    document.body.appendChild(a); a.click();
    setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},800);
  },"image/png");
}
document.getElementById("exportTemp").addEventListener("click",function(){exportImage("temp");});
document.getElementById("exportOneOne").addEventListener("click",function(){exportImage("oneone");});

/* ================= INIT ================= */
document.getElementById("logo").src="assets/logo.png";
if(document.getElementById("rpLogo")) document.getElementById("rpLogo").src="assets/logo.png";
renderRates();
buildChart();
refreshRates(false);
updateProvinceText();
renderBurden();
renderPerm();
