/* ===== charts.js — single-series charts =====
   Every chart here is one series doing one job, so colour is sequential /
   emphasis rather than categorical: the accent ramp carries magnitude and the
   amber/red stay reserved for status (always paired with a label, never colour
   alone). Meter tracks are a lighter step of the same ramp. Each chart ships a
   tap/hover readout and a numbers table, so nothing is colour-only. */

const ACCENT='#c6ff3d', TRACK='rgba(198,255,61,.09)', WARN='#ffb340', BAD='#ff5f56';
const INK='#9aa2b1', FAINT='#636b7a', GRID='#1e222a';

const esc = s => String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const nice = v => Number.isInteger(v) ? v : Math.round(v*10)/10;

/* ---------- meter list: name + aligned bar + figure per row ---------- */
export function meterList(rows, {unit='sets', showOver=true}={}){
  if(!rows.length) return '<p class="faint tiny">Nothing logged yet this week.</p>';
  const body = rows.map(r=>{
    const pct = Math.max(0, Math.min(1, r.value/r.target));
    const over = r.value > r.target*1.15;
    const fill = over && showOver ? WARN : ACCENT;
    const state = r.value>=r.target ? 'at target' : `${nice(r.target-r.value)} ${unit} short`;
    return `<div class="meter-row" role="group" aria-label="${esc(r.label)}: ${nice(r.value)} of ${r.target} ${unit}, ${state}">
      <div class="meter-nm">${esc(r.label)}</div>
      <div class="meter-bar"><span style="width:${(pct*100).toFixed(1)}%;background:${fill}"></span></div>
      <div class="meter-fig num">${nice(r.value)}<em>/${r.target}</em></div>
    </div>`;
  }).join('');
  return `<div class="meters">${body}</div>`;
}

export const METER_CSS = `
.meters{display:flex;flex-direction:column;gap:9px}
.meter-row{display:grid;grid-template-columns:84px 1fr 56px;gap:10px;align-items:center}
.meter-nm{font-size:12.5px;font-weight:600;color:${INK};overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.meter-bar{height:8px;border-radius:4px;background:${TRACK};overflow:hidden;box-shadow:inset 0 0 0 1px rgba(198,255,61,.1)}
.meter-bar span{display:block;height:100%;border-radius:4px;transition:width .45s cubic-bezier(.3,.9,.3,1)}
.meter-fig{font-size:12.5px;font-weight:700;text-align:right;color:#f2f4f8}
.meter-fig em{font-style:normal;font-weight:600;color:${FAINT};font-size:11px}
@media (max-width:360px){.meter-row{grid-template-columns:70px 1fr 50px}}
`;

/* ---------- trend line (single series) ---------- */
/* pts: [{x:'2026-01-04', y:151.2, label?}] */
export function trendLine(pts, {h=150, unit='', decimals=1, invertGood=false, id='t'}={}){
  if(pts.length<2) return `<p class="faint tiny">Two entries needed before a trend shows up.</p>`;
  const W=320, H=h, pad={t:14,r:10,b:20,l:30};
  const ys = pts.map(p=>p.y);
  let lo=Math.min(...ys), hi=Math.max(...ys);
  const span = (hi-lo)||1; lo-=span*0.18; hi+=span*0.18;
  const X = i => pad.l + (i/(pts.length-1))*(W-pad.l-pad.r);
  const Y = v => pad.t + (1-(v-lo)/(hi-lo))*(H-pad.t-pad.b);

  const line = pts.map((p,i)=>`${i?'L':'M'}${X(i).toFixed(1)},${Y(p.y).toFixed(1)}`).join('');
  const area = `${line}L${X(pts.length-1).toFixed(1)},${H-pad.b}L${X(0).toFixed(1)},${H-pad.b}Z`;

  const ticks=[lo+(hi-lo)*0.15, lo+(hi-lo)*0.5, lo+(hi-lo)*0.85];
  const grid = ticks.map(t=>
    `<line class="grid" x1="${pad.l}" x2="${W-pad.r}" y1="${Y(t).toFixed(1)}" y2="${Y(t).toFixed(1)}"/>
     <text class="lbl" x="2" y="${(Y(t)+3.4).toFixed(1)}">${nice(t).toFixed(decimals>0?0:0)}</text>`).join('');

  /* selective direct labels only: first, last, extreme */
  const iMax = ys.indexOf(Math.max(...ys)), iMin = ys.indexOf(Math.min(...ys));
  const marked = new Set([0, pts.length-1, invertGood?iMin:iMax]);
  const dots = pts.map((p,i)=>{
    const big = marked.has(i);
    return `<circle class="dot" cx="${X(i).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="${big?4.2:0}"
             ${big?'':'opacity="0"'}/>`;
  }).join('');
  const last = pts[pts.length-1];
  const endLbl = `<text x="${Math.min(W-pad.r, X(pts.length-1)+6).toFixed(1)}" y="${(Y(last.y)-8).toFixed(1)}"
      text-anchor="end" fill="#f2f4f8" font-size="11.5" font-weight="700">${nice(last.y)}${unit}</text>`;

  const hit = pts.map((p,i)=>
    `<rect x="${(X(i)-(W/pts.length/2)).toFixed(1)}" y="${pad.t}" width="${(W/pts.length).toFixed(1)}"
       height="${H-pad.t-pad.b}" fill="transparent" data-i="${i}"
       data-x="${esc(p.label||p.x)}" data-y="${nice(p.y)}${unit}"/>`).join('');

  return `<div class="chart-wrap" data-chart="${id}">
    <svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="height:${H}px">
      <defs><linearGradient id="ag-${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${ACCENT}" stop-opacity=".26"/>
        <stop offset="100%" stop-color="${ACCENT}" stop-opacity="0"/>
      </linearGradient></defs>
      ${grid}
      <path d="${area}" fill="url(#ag-${id})"/>
      <path class="ln" d="${line}"/>
      ${dots}${endLbl}
      <line class="cross" x1="0" x2="0" y1="${pad.t}" y2="${H-pad.b}" stroke="#fff" stroke-width="1" opacity="0"/>
      <g class="hits">${hit}</g>
    </svg>
    <div class="chart-tip" aria-live="polite"></div>
  </div>`;
}

/* ---------- bars (single series, e.g. sleep) ---------- */
export function barSeries(pts, {h=120, unit='', target=null, id='b'}={}){
  if(!pts.length) return `<p class="faint tiny">Nothing logged yet.</p>`;
  const W=320, H=h, pad={t:12,r:6,b:18,l:24};
  const hi = Math.max(target||0, ...pts.map(p=>p.y))*1.12 || 1;
  const n = pts.length;
  const slot = (W-pad.l-pad.r)/n;
  const bw = Math.max(5, Math.min(24, slot-2));          /* 2px surface gap */
  const Y = v => pad.t + (1-v/hi)*(H-pad.t-pad.b);
  const base = H-pad.b;

  const bars = pts.map((p,i)=>{
    const x = pad.l + i*slot + (slot-bw)/2;
    const y = Y(p.y), ht = Math.max(0, base-y);
    const col = p.flag==='bad' ? BAD : p.flag==='warn' ? WARN : ACCENT;
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${ht.toFixed(1)}"
      rx="4" fill="${col}" data-x="${esc(p.label||p.x)}" data-y="${nice(p.y)}${unit}"/>`;
  }).join('');

  const tgt = target ? `<line class="grid" x1="${pad.l}" x2="${W-pad.r}" y1="${Y(target).toFixed(1)}"
      y2="${Y(target).toFixed(1)}" stroke="${ACCENT}" stroke-dasharray="3 3" opacity=".55"/>
      <text class="lbl" x="${W-pad.r}" y="${(Y(target)-4).toFixed(1)}" text-anchor="end">target ${target}${unit}</text>` : '';

  const labels = pts.map((p,i)=> (n<=8 || i%Math.ceil(n/7)===0)
    ? `<text class="lbl" x="${(pad.l+i*slot+slot/2).toFixed(1)}" y="${H-5}" text-anchor="middle">${esc(p.short||'')}</text>`
    : '').join('');

  return `<div class="chart-wrap" data-chart="${id}">
    <svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="height:${H}px">
      <line class="grid" x1="${pad.l}" x2="${W-pad.r}" y1="${base}" y2="${base}"/>
      ${tgt}${bars}${labels}
    </svg>
    <div class="chart-tip" aria-live="polite"></div>
  </div>`;
}

/* ---------- sparkline for stat tiles ---------- */
export function spark(vals, {w=70, h=22, invertGood=false}={}){
  if(vals.length<2) return '';
  const lo=Math.min(...vals), hi=Math.max(...vals), sp=(hi-lo)||1;
  const d = vals.map((v,i)=>
    `${i?'L':'M'}${(i/(vals.length-1)*w).toFixed(1)},${(h-((v-lo)/sp)*h).toFixed(1)}`).join('');
  const rising = vals[vals.length-1] >= vals[0];
  const good = invertGood ? !rising : rising;
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block;overflow:visible">
    <path d="${d}" fill="none" stroke="${good?ACCENT:INK}" stroke-width="2"
      stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

/* ---------- numbers table (so nothing is colour-only) ---------- */
export function numbersTable(rows, cols){
  return `<table class="dtable"><thead><tr>${cols.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

export const TABLE_CSS = `
.dtable{width:100%;border-collapse:collapse;font-size:12.5px;margin-top:8px}
.dtable th{text-align:left;font-size:10px;letter-spacing:.07em;text-transform:uppercase;color:${FAINT};
  padding:6px 8px 6px 0;border-bottom:1px solid ${GRID};font-weight:700}
.dtable td{padding:7px 8px 7px 0;border-bottom:1px solid ${GRID};color:${INK};
  font-variant-numeric:tabular-nums}
.dtable tr td:first-child{color:#f2f4f8;font-weight:600}
.chart-wrap{position:relative}
.chart-tip{min-height:17px;font-size:11.5px;font-weight:600;color:${INK};text-align:center;padding-top:3px}
.chart-wrap svg.chart .cross{pointer-events:none}
`;

/* ---------- hydrate tap/hover readouts ---------- */
export function hydrateCharts(root=document){
  root.querySelectorAll('.chart-wrap').forEach(wrap=>{
    if(wrap.dataset.live) return;
    wrap.dataset.live = '1';
    const tip = wrap.querySelector('.chart-tip');
    const cross = wrap.querySelector('.cross');
    const marks = wrap.querySelectorAll('[data-y]');
    const show = el=>{
      if(!tip) return;
      tip.textContent = `${el.dataset.x} — ${el.dataset.y}`;
      if(cross){
        const x = el.tagName==='rect' && el.getAttribute('data-i')!==null
          ? Number(el.getAttribute('x'))+Number(el.getAttribute('width'))/2
          : Number(el.getAttribute('x'))+Number(el.getAttribute('width'))/2;
        cross.setAttribute('x1',x); cross.setAttribute('x2',x);
        cross.setAttribute('opacity','.4');
      }
    };
    const clear = ()=>{ if(tip) tip.textContent=''; if(cross) cross.setAttribute('opacity','0'); };
    marks.forEach(m=>{
      m.style.cursor='pointer';
      m.addEventListener('pointerenter', ()=>show(m));
      m.addEventListener('pointerdown', ()=>show(m));
    });
    wrap.addEventListener('pointerleave', clear);
  });
}
