/* ===== view-body.js — 3D model, 360 spin, compare, tape ===== */
import * as S from './store.js';
import {BodyViewer, profileFrom, defaultsFor} from './body3d.js';
import {volumeByMuscle, volumeByGroup, MUSCLES, PRIORITY} from './exercises.js';
import {weekStatus} from './program.js';
import {groupLabel} from './bodymap.js';
import {trendLine, numbersTable, spark} from './charts.js';
import {POSES, PHASES, poseName, urlFor, byPose} from './photos.js';
import {turntableOn} from './store.js';
import {stageMarkup, paintMap, loadFit, saveFit, attachCalibration} from './photomap.js';

const esc = s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

const FIELDS = [
  ['weight','Bodyweight','lb'],
  ['neck','Neck','in'],['shoulders','Shoulders','in'],['chest','Chest','in'],
  ['waistNavel','Waist at navel','in'],['waistNarrow','Waist narrowest','in'],['hips','Hips','in'],
  ['armLFlex','Left arm flexed','in'],['armRFlex','Right arm flexed','in'],
  ['armLRelax','Left arm relaxed','in'],['armRRelax','Right arm relaxed','in'],
  ['thighL','Left thigh','in'],['thighR','Right thigh','in'],
  ['calfL','Left calf','in'],['calfR','Right calf','in'],
];

let viewer = null;

export async function renderBody(){
  const app = await import('./app.js');
  const {state,$} = app;
  $('#bd-sub').textContent = {me:'Your body, lit up',model:'Measurement-driven figure',
    spin:'Your real photos, spun', compare:'Before and after',
    measure:'Tape and trend'}[state.bodyTab] || '';

  if(state.bodyTab!=='model' && viewer){ viewer.destroy(); viewer=null; }

  if(state.bodyTab==='me')      return renderMe(app);
  if(state.bodyTab==='model')   return renderModel(app);
  if(state.bodyTab==='spin')    return renderSpin(app);
  if(state.bodyTab==='compare') return renderCompare(app);
  return renderMeasure(app);
}

/* ---------------- his own body, lit up ----------------
   This is the answer to "it needs to be me". Not a generated likeness - his
   actual photograph, with the muscle regions laid over it and the ones he
   trained this week pulsing red. He lines the outline up once; it sticks. */
async function renderMe(app){
  const {state,$,toast} = app;
  const status = await weekStatus(state.date);
  const worked = volumeByGroup(status.vol);
  const daily  = await S.dailyOn(state.date);
  const sore   = daily.soreness || {};
  const fits   = await loadFit();

  /* most recent front and back shots, relaxed preferred, flexed as fallback */
  const pick = async (...poses) => {
    for(const po of poses){
      for(const ph of ['post','pre']){
        const rows = await byPose(po, ph);
        if(rows.length) return rows[rows.length-1];
      }
    }
    return null;
  };
  const frontRec = await pick('front_relaxed','front_flexed');
  const backRec  = await pick('back_relaxed','back_flexed');
  const frontUrl = frontRec ? urlFor(frontRec.blob, frontRec.id) : null;
  const backUrl  = backRec  ? urlFor(backRec.blob,  backRec.id)  : null;

  const anyPhoto = !!(frontUrl || backUrl);
  const lit = Object.entries(worked).filter(([,v])=>v>0)
    .sort((a,b)=>b[1]-a[1]).slice(0,4).map(([g])=>groupLabel(g).toLowerCase());

  $('#bd-body').innerHTML = `
    <div class="card">
      <div class="hd"><h3>This week, on you</h3>
        ${anyPhoto?`<button class="btn xs ghost" id="me-cal">Line it up</button>`:''}</div>
      <div class="pm-pair">
        ${stageMarkup('front', frontUrl, fits.front)}
        ${stageMarkup('back',  backUrl,  fits.back)}
      </div>
      <p class="tiny faint" style="margin:10px 0 0">
        ${anyPhoto
          ? (lit.length
              ? `Pulsing: ${esc(lit.join(', '))}. Brighter means more sets this week.`
              : 'Nothing logged this week yet — train and your body lights up.')
          : 'Shoot a front and back photo and they show up here with your week drawn on them.'}
      </p>
    </div>

    ${anyPhoto?`<div class="card" id="me-calcard" style="display:none">
      <div class="hd"><h3>Line it up</h3><button class="btn xs" id="me-done">Done</button></div>
      <p class="tiny muted" style="margin:0 0 10px">Drag the green outline onto your body. Pinch to size it,
      or use the buttons. You only do this once.</p>
      <div class="seg" id="me-which" style="margin-bottom:10px">
        <button data-w="front" class="on">Front</button><button data-w="back">Back</button>
      </div>
      <div class="pm-cal-row">
        <button class="btn sm ghost" data-adj="scale:-0.05">Smaller</button>
        <button class="btn sm ghost" data-adj="scale:0.05">Bigger</button>
        <button class="btn sm ghost" data-adj="width:-0.05">Narrower</button>
        <button class="btn sm ghost" data-adj="width:0.05">Wider</button>
        <button class="btn sm ghost" data-adj="reset">Reset</button>
      </div>
    </div>`:''}

    <div class="card">
      <div class="eyebrow">What this is</div>
      <p class="tiny muted" style="margin:7px 0 0">Your own photo with the muscle map over it. Red is what you
      trained this week, amber is what you marked sore. The 3D tab is still there for measurements and
      scrubbing back through time — this one is for seeing it on yourself.</p>
    </div>`;

  /* paint both stages */
  document.querySelectorAll('.pm-stage').forEach(st=>paintMap(st, {worked, sore}));

  if(!anyPhoto) return;

  /* calibration */
  const handles = {};
  let active = 'front';
  for(const v of ['front','back']){
    const st = document.querySelector(`.pm-stage[data-view="${v}"]`);
    if(st) handles[v] = attachCalibration(st, v, fits[v], f=>saveFit(v, f));
  }
  const calCard = document.getElementById('me-calcard');
  document.getElementById('me-cal').onclick = ()=>{
    const on = calCard.style.display === 'none';
    calCard.style.display = on ? '' : 'none';
    document.querySelectorAll('.pm-stage').forEach(st=>st.classList.toggle('cal', on));
    if(!on) toast('Saved');
  };
  document.getElementById('me-done').onclick = ()=>document.getElementById('me-cal').click();
  document.querySelectorAll('#me-which button').forEach(b=>b.onclick=()=>{
    active = b.dataset.w;
    document.querySelectorAll('#me-which button').forEach(x=>x.classList.toggle('on',x===b));
  });
  document.querySelectorAll('[data-adj]').forEach(b=>b.onclick=()=>{
    const h = handles[active]; if(!h) return;
    const [k,v] = b.dataset.adj.split(':');
    if(k==='reset') h.reset();
    else if(k==='scale') h.nudgeScale(Number(v));
    else if(k==='width') h.nudgeWidth(Number(v));
    saveFit(active, h.value());
  });
}

/* ---------------- 3D model ---------------- */
async function renderModel(app){
  const {state,$,sheet,closeSheet} = app;
  const hist = await S.measurementsSorted();
  const status = await weekStatus(state.date);

  $('#bd-body').innerHTML = `
    <div class="card flush">
      <canvas id="body3d"></canvas>
    </div>
    <div class="card">
      <div class="hd"><h3 id="b3d-when">${hist.length?S.prettyFull(hist[hist.length-1].date):'Estimated'}</h3>
        <div class="seg" style="width:auto"><button id="b3d-m-vol" class="on">Trained</button><button id="b3d-m-plain">Plain</button></div></div>
      ${hist.length>1?`
        <label class="tiny faint">Scrub through your measurements</label>
        <input id="b3d-date" class="inp" type="range" min="0" max="${hist.length-1}" value="${hist.length-1}" step="1" style="padding:8px 0">
        <div class="row between"><span class="tiny faint">${S.prettyDate(hist[0].date)}</span>
          <span class="tiny faint">${S.prettyDate(hist[hist.length-1].date)}</span></div>
        <button class="btn sm block ghost" id="b3d-ghost" style="margin-top:10px">Overlay where you started</button>
      `:`<p class="tiny faint" style="margin:0">Log a second set of measurements and this gets a date slider you can scrub.</p>`}
      <div id="b3d-readout" class="tiny muted" style="margin-top:12px">Drag to spin. Tap a muscle for its week.</div>
    </div>
    <div class="card">
      <div class="eyebrow">What this is</div>
      <div class="coach">Every ring of this mesh is sized from one of your tape measurements, so when your
      chest goes up an inch the chest here goes up an inch. It is geometry and highlighting, honestly
      labelled — <strong>it is not a scan and it will not look like your face.</strong> For "what do I
      actually look like", the <strong>360 tab</strong> is the real answer: those are your own photos.</div>
    </div>`;

  const canvas = $('#body3d');
  viewer = new BodyViewer(canvas);
  await viewer.init();

  const H = state.profile.heightIn, Wt = state.profile.weightLb;
  const profAt = i => profileFrom(hist[i]||null, H, hist[i]?.weight||Wt);
  let idx = Math.max(0, hist.length-1);
  let mode = 'vol';
  let ghost = false;

  const vol = volumeByGroup(status.vol);
  const paint = ()=>{
    viewer.setFigure(profAt(idx), {ghostProfile: ghost && hist.length>1 ? profAt(0) : null});
    if(mode==='vol') viewer.tint(vol, 'volume');
    else viewer.tint({}, 'volume');
    $('#b3d-when').textContent = hist[idx] ? S.prettyFull(hist[idx].date) : 'Estimated from height and weight';
  };
  paint();

  viewer.onPick = (zone)=>{
    const ms = Object.entries(PRIORITY).filter(([m])=>MUSCLES[m]?.group===zone);
    if(!ms.length){ $('#b3d-readout').textContent = groupLabel(zone); return; }
    const lines = ms.map(([m,cfg])=>{
      const r = status.rows.find(x=>x.m===m);
      return `${MUSCLES[m].name} ${r?.done??0}/${cfg.target}`;
    }).join(' · ');
    $('#b3d-readout').innerHTML = `<strong style="color:var(--txt)">${esc(groupLabel(zone))}</strong> — ${esc(lines)} sets this week`;
    navigator.vibrate?.(10);
  };

  $('#b3d-date')?.addEventListener('input', e=>{ idx = Number(e.target.value); paint(); });
  $('#b3d-m-vol').onclick = e=>{ mode='vol'; e.target.classList.add('on'); $('#b3d-m-plain').classList.remove('on'); paint(); };
  $('#b3d-m-plain').onclick = e=>{ mode='plain'; e.target.classList.add('on'); $('#b3d-m-vol').classList.remove('on'); paint(); };
  $('#b3d-ghost')?.addEventListener('click', e=>{
    ghost = !ghost;
    e.target.textContent = ghost?'Hide the starting overlay':'Overlay where you started';
    paint();
  });
}

/* ---------------- 360 spin ---------------- */
async function renderSpin(app){
  const {state,$} = app;
  const dates = (await S.photoDates()).reverse();
  const withTT = [];
  for(const d of dates){ const f = await turntableOn(d); if(f.length>=4) withTT.push({date:d, frames:f}); }

  if(!withTT.length){
    $('#bd-body').innerHTML = `<div class="card"><div class="empty">
      <svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 1 1-9 9"/><path d="M3 3v6h6"/></svg>
      <p>No 360 set yet.</p>
      <p class="tiny">Twelve shots 30° apart turns into a spin-around of you that you can drag.
      It's real photos, so it looks exactly like you.</p>
      <button class="btn primary sm" id="sp-go" style="margin-top:14px">Shoot a 360</button>
    </div></div>`;
    document.getElementById('sp-go').onclick = ()=>app.go('photos');
    return;
  }

  let sel = 0;
  const render = ()=>{
    const set = withTT[sel];
    $('#bd-body').innerHTML = `
      <div class="card flush">
        <div id="tt-stage">
          ${set.frames.map((f,i)=>`<img src="${urlFor(f.blob, f.id)}" class="${i===0?'on':''}" alt="">`).join('')}
          <div id="tt-hint">drag to spin</div>
        </div>
      </div>
      <div class="card">
        <div class="hd"><h3>${S.prettyFull(set.date)}</h3>
          <span class="tiny faint">${set.frames.length} angles</span></div>
        <div class="tt-dots">${set.frames.map((_,i)=>`<i class="${i===0?'on':''}"></i>`).join('')}</div>
        ${withTT.length>1?`<label class="tiny faint" style="display:block;margin-top:14px">Session</label>
          <div class="chips" style="margin-top:6px">${withTT.map((s,i)=>
            `<button class="chip ${i===sel?'on':''}" data-tt="${i}">${S.prettyDate(s.date)}</button>`).join('')}</div>`:''}
      </div>
      <div class="card">
        <div class="eyebrow">Why this instead of a scan</div>
        <div class="coach">A phone can't photogrammetry a person well — skin has no texture to track and
        you move. So this doesn't try. It shows your <strong>actual photographs</strong> in sequence, which
        reads as a rotating model and is 100% you, with no AI guessing and nothing invented.</div>
      </div>`;

    const stage = document.getElementById('tt-stage');
    const imgs  = [...stage.querySelectorAll('img')];
    const dots  = [...document.querySelectorAll('.tt-dots i')];
    let cur = 0, drag = null;
    const show = i=>{
      cur = ((i % imgs.length) + imgs.length) % imgs.length;
      imgs.forEach((im,k)=>im.classList.toggle('on', k===cur));
      dots.forEach((d,k)=>d.classList.toggle('on', k===cur));
    };
    const pt = e => e.touches ? e.touches[0] : e;
    stage.addEventListener('pointerdown', e=>{ drag={x:pt(e).clientX, start:cur}; document.getElementById('tt-hint').style.opacity=0; });
    stage.addEventListener('pointermove', e=>{
      if(!drag) return;
      const dx = pt(e).clientX - drag.x;
      show(drag.start + Math.round(dx/26));
      e.preventDefault();
    }, {passive:false});
    addEventListener('pointerup', ()=>drag=null);

    document.querySelectorAll('[data-tt]').forEach(b=>b.onclick=()=>{ sel=Number(b.dataset.tt); render(); });
  };
  render();
}

/* ---------------- compare ---------------- */
async function renderCompare(app){
  const {state,$} = app;
  let pose = 'front_relaxed', phase = 'post', mode = 'slider';

  const build = async ()=>{
    const rows = await byPose(pose, phase);
    const controls = `
      <div class="card">
        <label class="tiny faint">Pose</label>
        <div class="chips" style="margin:6px 0 12px">${POSES.map(p=>
          `<button class="chip ${p.id===pose?'on':''}" data-pose="${p.id}">${p.name}</button>`).join('')}</div>
        <label class="tiny faint">Before or after the workout</label>
        <div class="chips" style="margin:6px 0 12px">${PHASES.map(p=>
          `<button class="chip ${p.id===phase?'on':''}" data-phase="${p.id}">${p.name}</button>`).join('')}</div>
        <div class="seg">${[['slider','Slider'],['side','Side by side'],['lapse','Timelapse']].map(([v,l])=>
          `<button data-mode="${v}" class="${mode===v?'on':''}">${l}</button>`).join('')}</div>
      </div>`;

    let stage;
    if(rows.length<2){
      stage = `<div class="card"><div class="empty"><p>Need two of this shot to compare.</p>
        <p class="tiny">You have ${rows.length}. Shoot the same pose on another day and it shows up here.</p></div></div>`;
    }else if(mode==='slider'){
      const a = rows[0], b = rows[rows.length-1];
      stage = `<div class="card flush">
          <div class="cmp-slider" id="cmp">
            <img src="${urlFor(a.blob,a.id)}" alt="earlier">
            <img src="${urlFor(b.blob,b.id)}" class="after" alt="latest">
            <div class="cmp-handle"></div>
          </div></div>
        <div class="card"><div class="row between">
          <div><div class="eyebrow">Left</div><div class="tiny">${S.prettyFull(a.date)}</div></div>
          <div class="tiny faint num">${S.daysBetween(a.date,b.date)} days</div>
          <div style="text-align:right"><div class="eyebrow">Right</div><div class="tiny">${S.prettyFull(b.date)}</div></div>
        </div></div>`;
    }else if(mode==='side'){
      const a = rows[0], b = rows[rows.length-1];
      stage = `<div class="card">
        <div class="cmp-side">
          <figure><img src="${urlFor(a.blob,a.id)}" alt=""><figcaption>${S.prettyFull(a.date)}</figcaption></figure>
          <figure><img src="${urlFor(b.blob,b.id)}" alt=""><figcaption>${S.prettyFull(b.date)}</figcaption></figure>
        </div>
        <p class="tiny faint" style="margin:10px 0 0;text-align:center">${S.daysBetween(a.date,b.date)} days apart</p></div>`;
    }else{
      stage = `<div class="card flush"><div class="cmp-stage" id="lapse">
          ${rows.map((r,i)=>`<img src="${urlFor(r.blob,r.id)}" style="position:absolute;inset:0;opacity:${i?0:1}" alt="">`).join('')}
        </div></div>
        <div class="card">
          <div class="row between" style="margin-bottom:10px">
            <span class="tiny num" id="lp-date">${S.prettyFull(rows[0].date)}</span>
            <span class="tiny faint num">${rows.length} shots</span></div>
          <input id="lp-scrub" class="inp" type="range" min="0" max="${rows.length-1}" value="0" step="1" style="padding:8px 0">
          <button class="btn primary block" id="lp-play" style="margin-top:10px">Play</button>
        </div>`;
    }

    $('#bd-body').innerHTML = controls + stage;

    document.querySelectorAll('[data-pose]').forEach(b=>b.onclick=()=>{ pose=b.dataset.pose; build(); });
    document.querySelectorAll('[data-phase]').forEach(b=>b.onclick=()=>{ phase=b.dataset.phase; build(); });
    document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{ mode=b.dataset.mode; build(); });

    /* slider drag */
    const cmp = document.getElementById('cmp');
    if(cmp){
      const after = cmp.querySelector('.after'), handle = cmp.querySelector('.cmp-handle');
      const set = x=>{
        const r = cmp.getBoundingClientRect();
        const p = Math.max(0, Math.min(1, (x-r.left)/r.width));
        after.style.clipPath = `inset(0 0 0 ${p*100}%)`;
        handle.style.left = `${p*100}%`;
      };
      let on = false;
      cmp.addEventListener('pointerdown', e=>{ on=true; set(e.clientX); });
      cmp.addEventListener('pointermove', e=>{ if(on){ set(e.clientX); e.preventDefault(); } }, {passive:false});
      addEventListener('pointerup', ()=>on=false);
    }

    /* timelapse */
    const lapse = document.getElementById('lapse');
    if(lapse){
      const imgs = [...lapse.querySelectorAll('img')];
      const rowsL = await byPose(pose, phase);
      const show = i=>{
        imgs.forEach((im,k)=>im.style.opacity = k===i?1:0);
        document.getElementById('lp-date').textContent = S.prettyFull(rowsL[i].date);
        document.getElementById('lp-scrub').value = i;
      };
      document.getElementById('lp-scrub').oninput = e=>show(Number(e.target.value));
      let timer=null;
      document.getElementById('lp-play').onclick = e=>{
        if(timer){ clearInterval(timer); timer=null; e.target.textContent='Play'; return; }
        e.target.textContent='Stop'; let i=0;
        timer = setInterval(()=>{ show(i); i=(i+1)%imgs.length; }, 420);
      };
    }
  };
  await build();
}

/* ---------------- tape ---------------- */
async function renderMeasure(app){
  const {state,$,sheet,closeSheet,toast,refresh} = app;
  const hist = await S.measurementsSorted();
  const latest = hist[hist.length-1];
  const prev = hist[hist.length-2];
  let focus = 'chest';

  const delta = k=>{
    if(!latest||!prev||latest[k]==null||prev[k]==null) return null;
    return Math.round((latest[k]-prev[k])*10)/10;
  };
  const tiles = ['weight','chest','waistNavel','armRFlex','thighR','shoulders'].map(k=>{
    const f = FIELDS.find(x=>x[0]===k);
    const d = delta(k);
    const good = k==='waistNavel' ? (d!=null&&d<=0) : (d!=null&&d>=0);
    const vals = hist.map(h=>h[k]).filter(v=>v!=null);
    return `<div class="tile">
      <div class="k">${esc(f[1])}</div>
      <div class="v num">${latest?.[k]??'—'}<span class="u">${f[2]}</span></div>
      ${d!=null?`<div class="d ${d===0?'flat':good?'up':'down'}">${d>0?'+':''}${d} ${f[2]}</div>`:'<div class="d flat">—</div>'}
      ${vals.length>1?`<div style="margin-top:7px">${spark(vals,{invertGood:k==='waistNavel'})}</div>`:''}
    </div>`;
  }).join('');

  const pts = hist.filter(h=>h[focus]!=null).map(h=>({x:h.date, label:S.prettyDate(h.date), y:Number(h[focus])}));
  const ff = FIELDS.find(x=>x[0]===focus);

  $('#bd-body').innerHTML = `
    <div class="card">
      <div class="hd"><h3>Latest</h3>
        <button class="btn xs primary" id="m-new">${latest?.date===S.today()?'Edit today':'Take measurements'}</button></div>
      ${latest?`<div class="tiles">${tiles}</div>
        <p class="tiny faint" style="margin:11px 0 0">${S.prettyFull(latest.date)}${prev?` · change since ${S.prettyDate(prev.date)}`:''}</p>`
        :'<p class="faint tiny" style="margin:0">Nothing taped yet. Once a week is plenty.</p>'}
    </div>
    ${hist.length>1?`<div class="card">
      <div class="hd"><h3>${esc(ff[1])}</h3><span class="tiny faint">${ff[2]}</span></div>
      ${trendLine(pts,{unit:' '+ff[2], invertGood:focus==='waistNavel', id:'meas'})}
      <div class="chips" style="margin-top:12px">${FIELDS.map(f=>
        `<button class="chip ${f[0]===focus?'on':''}" data-focus="${f[0]}" style="font-size:12px;padding:5px 10px">${f[1]}</button>`).join('')}</div>
      <details style="margin-top:12px"><summary class="tiny faint" style="cursor:pointer">Show the numbers</summary>
        ${numbersTable(hist.slice().reverse().map(h=>[S.prettyDate(h.date), h[focus]??'—']), ['Date', ff[1]])}
      </details>
    </div>`:''}
    <div class="card">
      <div class="eyebrow">Taping it the same way every time</div>
      <div class="coach">Measure first thing in the morning, before food, before training — not after a
      session when everything is pumped. Same spot every week: waist across the navel, arm at the
      biggest point flexed, thigh at the midpoint between hip and knee. <strong>Write it down even
      when it hasn't moved</strong> — flat weeks are data, and the trend is the only thing that matters.</div>
    </div>`;

  document.querySelectorAll('[data-focus]').forEach(b=>b.onclick=()=>{ focus=b.dataset.focus; renderMeasure(app); });
  document.getElementById('m-new').onclick = ()=>{
    const cur = hist.find(h=>h.date===S.today()) || {};
    sheet(`<div class="sheet-hd"><h2>Measurements</h2><button class="btn xs ghost" id="mm-x">Close</button></div>
      <p class="tiny faint" style="margin-top:0">${S.prettyFull(S.today())} · leave anything blank you didn't take</p>
      <div class="grid2">${FIELDS.map(([k,l,u])=>`
        <div class="field"><label>${l} (${u})</label>
          <input class="inp num" data-mf="${k}" type="number" step="0.1" inputmode="decimal" value="${cur[k]??''}"></div>`).join('')}</div>
      <button class="btn primary block" id="mm-save">Save</button>`);
    document.getElementById('mm-x').onclick = closeSheet;
    document.getElementById('mm-save').onclick = async ()=>{
      const rec = {date:S.today()};
      document.querySelectorAll('[data-mf]').forEach(i=>{
        if(i.value!=='') rec[i.dataset.mf] = Number(i.value);
      });
      await S.DB.put('measurements', rec);
      if(rec.weight) await app.saveProfile({weightLb:rec.weight});
      closeSheet(); toast('Measurements saved'); renderBody();
    };
  };
}
