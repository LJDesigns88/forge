/* ===== view-train.js — the session logger ===== */
import * as S from './store.js';
import {buildSession, planFor, progressionFor} from './program.js';
import {EXERCISES, byId, available, volumeByMuscle, volumeByGroup, e1rm, MUSCLES, plateText} from './exercises.js';
import {bodyMapMarkup, paintSession, groupLabel} from './bodymap.js';

const esc = s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

const ex_rest = it => (it.ex?.rest || 90);
let restTimer = null;

/* live draft of the session being logged */
let draft = null;

export async function renderTrain(opts={}){
  const app = await import('./app.js');
  const {state, $, sheet, closeSheet, toast, refresh, go, openCamera, queueStandard} = app;
  const date = state.date;
  const where = opts.where || draft?.where || (planFor(date).school ? 'school' : 'home');

  if(opts.history) return renderHistory(app);

  /* load or build the draft */
  if(!draft || draft.date!==date || draft.where!==where){
    const existing = (await S.sessionsOn(date)).find(s=>s.where===where);
    if(existing){
      draft = {...existing, items:null};
    }else{
      const daily = await S.dailyOn(date);
      const built = await buildSession({date, where, inv:state.inv,
        bodyweight:state.profile.weightLb, daily,
        baselines:state.baselines, adjust:state.adjust});
      draft = {
        id:S.uid(), date, where, title:built.title, tpl:built.tpl||null, created:Date.now(),
        exercises: where==='school' ? [] : built.items.map(it=>({
          exId: it.ex.id,
          target: it.target,
          reason: it.reason,
          warn: !!it.gearWarning,
          coach: it.coach || null,
          rest: it.rest || ex_rest(it),
          rir: it.rir,
          superset: it.superset || null,
          target: it.weight || null,
          sets: Array.from({length:it.sets},()=>({weight:it.weight||'', reps:it.reps||'', rpe:'', done:false})),
        })),
        notes:'', feeling:null,
      };
      draft._built = built;
    }
  }

  $('#tr-sub').textContent = `${S.prettyFull(date)} · ${where==='school'?'School PT':'Home'}`;

  const built = draft._built;
  const totalSets = (draft.exercises||[]).reduce((a,e)=>a+(e.sets||[]).length,0);
  const doneSets  = (draft.exercises||[]).reduce((a,e)=>a+(e.sets||[]).filter(s=>s.done).length,0);
  const head = `<div class="card">
    <div class="hd">
      <div class="grow"><h3>${esc(draft.title||'Session')}</h3>
        <div class="tiny faint">${where==='school'
          ? 'Coach-run — log what you actually did'
          : `${built?.tag||''}${built?.tag?' · ':''}${Math.max(15,Math.round((built?.mins||40)*totalSets/Math.max(1,(built?.items||[]).reduce((a,i)=>a+i.sets,0)||totalSets)))} min · ${totalSets} sets`}</div></div>
      ${totalSets?`<div class="prog-ring" style="--p:${Math.round(doneSets/totalSets*100)}">
        <span class="num">${doneSets}<i>/${totalSets}</i></span></div>`:''}
    </div>
    <div class="seg">
      <button data-w="school" class="${where==='school'?'on':''}">School PT</button>
      <button data-w="home" class="${where==='home'?'on':''}">Home</button>
    </div>
    ${built?.why?`<p class="tiny muted" style="margin:12px 0 0">${esc(built.why)}</p>`:''}
    ${built?.dropped?.length?`<p class="vmsg" style="margin:10px 0 0">Skipped ${built.dropped.map(esc).join(', ')} — PT already hit that today, and doing it twice is fatigue, not progress.</p>`:''}
    ${built?.trimMsg?`<p class="vmsg warn" style="margin:11px 0 0">${esc(built.trimMsg)}</p>`:''}
  </div>`;

  const list = await Promise.all((draft.exercises||[]).map((e,i)=>exCard(e,i)));
  const body = list.join('') || `<div class="empty">
    <svg viewBox="0 0 24 24"><path d="M6.5 7v10M17.5 7v10M3 9.5v5M21 9.5v5M6.5 12h11"/></svg>
    <p>No lifts yet.</p><p class="tiny">Add what you did, or what you're about to do.</p></div>`;

  const foot = `
    <button class="btn block ghost" id="tr-add" style="margin-bottom:12px">+ Add a lift</button>
    <div class="card">
      <div class="field"><label>How did it feel?</label>
        <div class="chips">
          ${[['great','Great'],['solid','Solid'],['flat','Flat'],['rough','Rough']]
            .map(([v,l])=>`<button class="chip ${draft.feeling===v?'on':''}" data-feel="${v}">${l}</button>`).join('')}
        </div></div>
      <div class="field" style="margin-bottom:0"><label>Notes</label>
        <textarea class="inp" id="tr-notes" placeholder="What the coach said, what hurt, what felt easy">${esc(draft.notes||'')}</textarea></div>
    </div>
    <div class="row" style="gap:8px">
      <button class="btn grow ghost" id="tr-save">Save draft</button>
      <button class="btn grow primary" id="tr-finish">Finish session</button>
    </div>`;

  $('#tr-body').innerHTML = head + body + foot;

  /* ---- wiring ---- */
  document.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{ draft=null; go('train',{where:b.dataset.w}); });
  document.querySelectorAll('[data-feel]').forEach(b=>b.onclick=()=>{
    draft.feeling = b.dataset.feel;
    document.querySelectorAll('[data-feel]').forEach(x=>x.classList.toggle('on',x===b));
  });
  $('#tr-notes').oninput = e=>draft.notes = e.target.value;
  $('#tr-add').onclick = ()=>pickExercise(app, where);
  $('#tr-history').onclick = ()=>renderHistory(app);
  $('#tr-save').onclick = async ()=>{ await persist(); toast('Draft saved'); };
  $('#tr-finish').onclick = ()=>finish(app);

  /* set inputs */
  document.querySelectorAll('[data-set]').forEach(inp=>{
    inp.oninput = ()=>{
      const [ei,si,k] = inp.dataset.set.split(':');
      draft.exercises[ei].sets[si][k] = inp.value;
    };
  });
  document.querySelectorAll('[data-done]').forEach(b=>b.onclick=async ()=>{
    const [ei,si] = b.dataset.done.split(':').map(Number);
    const st = draft.exercises[ei].sets[si];
    st.done = !st.done;
    if(st.done && (st.weight===''||st.weight==null)){
      const pres = draft.exercises[ei];
      st.weight = document.querySelector(`[data-set="${ei}:${si}:weight"]`)?.value || '';
    }
    b.closest('.setrow').classList.toggle('ok', st.done);
    navigator.vibrate?.(14);
    if(st.done) startRest(draft.exercises[ei].rest || 90);
    const ring = document.querySelector('.prog-ring');
    if(ring){
      const all = draft.exercises.reduce((a,e)=>a+(e.sets||[]).length,0);
      const dn  = draft.exercises.reduce((a,e)=>a+(e.sets||[]).filter(x=>x.done).length,0);
      ring.style.setProperty('--p', Math.round(dn/all*100));
      ring.querySelector('.num').innerHTML = dn + '<i>/' + all + '</i>';
    }
    await persist();
  });
  document.querySelectorAll('[data-addset]').forEach(b=>b.onclick=async ()=>{
    const ei = Number(b.dataset.addset);
    const sets = draft.exercises[ei].sets;
    const last = sets[sets.length-1] || {weight:'',reps:''};
    sets.push({weight:last.weight, reps:last.reps, rpe:'', done:false});
    await persist(); refresh({where});
  });
  document.querySelectorAll('[data-delex]').forEach(b=>b.onclick=async ()=>{
    draft.exercises.splice(Number(b.dataset.delex),1);
    await persist(); refresh({where});
  });
  document.querySelectorAll('[data-nudge]').forEach(b=>b.onclick=async ()=>{
    const [exId, dir] = b.dataset.nudge.split(':');
    const next = await app.nudgeLoad(exId, Number(dir));
    const pct  = Math.round(next*100);
    toast(Number(dir) < 0
      ? `Noted — ${byId(exId).name} comes back lighter${pct?` (${pct}%)`:''}`
      : `Noted — ${byId(exId).name} goes up next time${pct?` (+${pct}%)`:''}`);
    b.closest('.fb')?.querySelectorAll('button').forEach(x=>x.classList.remove('on'));
    b.classList.add('on');
  });
  document.querySelectorAll('[data-why]').forEach(b=>b.onclick=()=>{
    const e = draft.exercises[Number(b.dataset.why)];
    const ex = byId(e.exId);
    sheet(`<div class="sheet-hd"><h2>${esc(ex.name)}</h2><button class="btn xs ghost" id="w-x">Close</button></div>
      <p class="muted" style="margin-top:0">${esc(e.reason||'Logged manually.')}</p>
      ${ex.note?`<p class="tiny faint">${esc(ex.note)}</p>`:''}
      <h3 style="font-size:14px;margin:16px 0 8px">What it works</h3>
      ${Object.entries(ex.m).sort((a,b)=>b[1]-a[1]).map(([m,f])=>
        `<div class="row between" style="padding:6px 0">
          <span class="tiny muted">${MUSCLES[m]?.name||m}</span>
          <span class="tiny faint num">${f>=1?'primary':f>=.5?'secondary':'light'}</span></div>`).join('')}
      <h3 style="font-size:14px;margin:16px 0 8px">Target range</h3>
      <p class="tiny muted">${ex.reps[0]}–${ex.reps[1]} reps · rest ${Math.round(ex.rest/60*10)/10} min.
      Hit the top of the range on every set and the weight goes up next time.</p>`);
    document.getElementById('w-x').onclick = closeSheet;
  });
}

/* He has a 5 lb bar and plates in 25/15/10/6/2.5. "92 lb" is not obvious
   arithmetic to do between sets, so spell out what goes on the bar. */
function plateHint(ex, e){
  try{
    const w = Number(e.target);
    if(!w || ex.load !== 'weight') return '';
    const app = window.__forgeState;
    const inv = app?.inv; if(!inv) return '';
    if(ex.equip.includes('db')) return `<div class="plates">Dumbbells: ${w} lb each hand</div>`;
    const bar = ex.equip.includes('ezbar') ? (inv.ezbarWeight||45)
              : ex.equip.includes('bar')   ? (inv.barWeight||5) : null;
    if(bar == null) return '';
    const txt = plateText(w, bar, inv);
    return `<div class="plates"><b class="num">${w} lb</b> — ${esc(txt)}</div>`;
  }catch(_){ return ''; }
}

function repLabel(ex){
  const [lo,hi] = ex.reps;
  if(ex.load==='time') return lo===hi ? `${lo} sec` : `${lo}–${hi} sec`;
  if(ex.load==='dist') return 'distance / height';
  if(lo===hi) return `${lo} rep${lo===1?'':'s'}`;
  return `${lo}–${hi} reps`;
}

async function exCard(e, i){
  const ex = byId(e.exId);
  if(!ex) return '';
  const last = await S.lastSessionWith(e.exId);
  const prev = last ? (last.entry.sets||[]).filter(s=>s.done)
    .map(s=>`${s.weight||'bw'}×${s.reps}`).join('  ·  ') : null;
  const pr = await S.DB.get('prs', e.exId);

  const rows = (e.sets||[]).map((s,si)=>`
    <div class="setrow ${s.done?'ok':''}">
      <div class="sn">${si+1}</div>
      <input class="inp num" data-set="${i}:${si}:weight" value="${esc(s.weight)}"
        inputmode="decimal" placeholder="${ex.load==='weight'?'lb':'—'}" ${ex.load==='bw'?'disabled':''}>
      <input class="inp num" data-set="${i}:${si}:reps" value="${esc(s.reps)}"
        inputmode="numeric" placeholder="${ex.load==='time'?'sec':'reps'}">
      <input class="inp num" data-set="${i}:${si}:rpe" value="${esc(s.rpe)}"
        inputmode="numeric" placeholder="RPE">
      <button class="done" data-done="${i}:${si}" aria-label="Mark set done">
        <svg viewBox="0 0 24 24"><path d="M5 13l4 4L19 7"/></svg></button>
    </div>`).join('');

  const restLbl = e.rest ? (e.rest>=60 ? `${(e.rest/60).toFixed(e.rest%60?1:0)} min rest` : `${e.rest}s rest`) : '';
  const rirLbl  = e.rir===0 ? 'to failure' : e.rir===1 ? 'leave 1 rep' : e.rir ? `leave ${e.rir}` : '';

  return `<div class="ex">
    <div class="ex-hd">
      <div class="grow"><div class="nm">${esc(ex.name)}</div>
        <div class="tgt">${(e.sets||[]).length} × ${repLabel(ex)}${restLbl?` · ${restLbl}`:''}${rirLbl?` · ${rirLbl}`:''}</div>
        ${e.superset?`<div class="ss-badge">superset with ${esc(byId(e.superset)?.name||e.superset)}</div>`:''}</div>
      <button class="btn xs ghost" data-why="${i}" aria-label="Why this lift">?</button>
      <button class="btn xs ghost" data-delex="${i}" aria-label="Remove">✕</button>
    </div>
    <div class="ex-body">
      ${e.coach?`<div class="cue">${esc(e.coach)}</div>`:''}
      ${plateHint(ex, e)}
      ${prev?`<div class="prev">Last: ${esc(prev)}${pr?`  <span class="pr-flag">PR ${pr.weight}×${pr.reps}</span>`:''}</div>`
            :`<div class="prev">First time on this one.</div>`}
      ${e.warn?`<div class="cue warn">${esc(e.reason)}</div>`:''}
      <div class="setlbl"><span></span><span>Weight</span><span>Reps</span><span>RPE</span><span></span></div>
      ${rows}
      <div class="row between" style="margin-top:6px">
        <button class="btn xs ghost" data-addset="${i}">+ set</button>
        <div class="fb">
          <span class="fb-k">felt</span>
          <button class="btn xs ghost" data-nudge="${e.exId}:-1">Too heavy</button>
          <button class="btn xs ghost" data-nudge="${e.exId}:1">Too easy</button>
        </div>
      </div>
    </div>
  </div>`;
}

async function persist(){
  if(!draft) return;
  const clean = {...draft}; delete clean._built; delete clean.items;
  await S.DB.put('sessions', clean);
}

async function finish(app){
  const {sheet, closeSheet, toast, refresh, go, openCamera, queueStandard, state} = app;
  const doneSets = (draft.exercises||[]).flatMap(e=>(e.sets||[]).filter(s=>s.done));
  if(!doneSets.length){ toast('Tick off at least one set first'); return; }

  await persist();

  /* PRs */
  const newPRs = [];
  for(const e of draft.exercises){
    const ex = byId(e.exId); if(!ex || ex.load!=='weight') continue;
    for(const s of (e.sets||[]).filter(x=>x.done)){
      const w = Number(s.weight)||0, r = Number(s.reps)||0;
      if(!w||!r) continue;
      const est = e1rm(w,r);
      const cur = await S.DB.get('prs', e.exId);
      if(!cur || est > (cur.e1rm||0)){
        await S.DB.put('prs',{exId:e.exId, weight:w, reps:r, e1rm:est, date:draft.date});
        newPRs.push(`${ex.name} — ${w}×${r}`);
      }
    }
  }

  const vol = volumeByMuscle([draft]);
  const byGroup = volumeByGroup(vol);
  const top = Object.entries(vol).sort((a,b)=>b[1]-a[1]).slice(0,5);

  sheet(`<div class="sheet-hd"><h2>Session logged</h2><button class="btn xs ghost" id="fin-x">Close</button></div>
    ${newPRs.length?`<div class="card" style="border-color:var(--accent-dim);background:rgba(198,255,61,.07)">
      <div class="eyebrow" style="color:var(--accent)">New best</div>
      ${newPRs.map(p=>`<div class="tiny" style="font-weight:650;margin-top:4px">${esc(p)}</div>`).join('')}
    </div>`:''}
    <p class="muted tiny" style="margin-top:0">${doneSets.length} working sets. Here's exactly what you hit:</p>
    <div id="fin-map">${bodyMapMarkup()}</div>
    <div style="margin-top:12px">
      ${top.map(([m,v])=>`<div class="row between" style="padding:6px 0">
        <span class="tiny muted">${MUSCLES[m]?.name||m}</span>
        <span class="tiny num" style="font-weight:700">${Math.round(v*10)/10} sets</span></div>`).join('')}
    </div>
    <div class="sep"></div>
    <p class="tiny faint">Take the after shots now while the pump is up — that's the comparison you actually wanted.</p>
    <button class="btn primary block" id="fin-shoot" style="margin-bottom:8px">After photos</button>
    <button class="btn ghost block" id="fin-done">Done</button>`);

  paintSession(document.getElementById('fin-map'), byGroup);
  document.getElementById('fin-x').onclick = closeSheet;
  document.getElementById('fin-done').onclick = ()=>{ closeSheet(); draft=null; go('today'); };
  document.getElementById('fin-shoot').onclick = ()=>{
    const d = draft.date, id = draft.id;
    closeSheet(); draft=null;
    openCamera({queue:queueStandard('post'), date:d, sessionId:id});
  };
}

/* ---------- exercise picker ---------- */
async function pickExercise(app, where){
  const {sheet, closeSheet, refresh, state, toast} = app;
  const pool = available(state.inv, where);
  const groups = {};
  for(const ex of pool){
    const g = MUSCLES[Object.keys(ex.m)[0]]?.group || 'other';
    (groups[g] ||= []).push(ex);
  }
  sheet(`<div class="sheet-hd"><h2>Add a lift</h2><button class="btn xs ghost" id="p-x">Close</button></div>
    <input class="inp" id="p-search" placeholder="Search" style="margin-bottom:12px">
    <div id="p-list">
      ${Object.entries(groups).map(([g,list])=>`
        <div class="eyebrow" style="margin:14px 0 6px">${esc(groupLabel(g))}</div>
        ${list.map(ex=>`<button class="list-item" data-pick="${ex.id}" style="width:100%;text-align:left">
          <div class="grow"><div class="nm">${esc(ex.name)}</div>
            <div class="mt">${ex.reps[0]}–${ex.reps[1]} reps${ex.where==='school'?' · school gym':''}</div></div>
          <span class="faint">+</span></button>`).join('')}
      `).join('')}
    </div>`);

  const wire = ()=>document.querySelectorAll('[data-pick]').forEach(b=>b.onclick=async ()=>{
    const ex = byId(b.dataset.pick);
    const hist = (await S.sessionsSorted())
      .filter(s=>(s.exercises||[]).some(x=>x.exId===ex.id))
      .map(s=>({date:s.date, sets:(s.exercises.find(x=>x.exId===ex.id)||{}).sets||[]}))
      .reverse();
    const p = progressionFor(ex, hist, state.inv, state.profile.weightLb);
    draft.exercises.push({
      exId:ex.id, reason:p.reason,
      sets:Array.from({length:p.sets},()=>({weight:p.weight||'',reps:p.reps||'',rpe:'',done:false})),
    });
    await persist(); closeSheet(); refresh({where});
  });
  wire();

  document.getElementById('p-x').onclick = closeSheet;
  document.getElementById('p-search').oninput = e=>{
    const q = e.target.value.toLowerCase();
    document.querySelectorAll('#p-list [data-pick]').forEach(b=>{
      const ex = byId(b.dataset.pick);
      b.style.display = ex.name.toLowerCase().includes(q) ? '' : 'none';
    });
  };
}

/* ---------- history ---------- */
async function renderHistory(app){
  const {$, sheet, closeSheet, go} = app;
  const all = await S.sessionsSorted();
  const rows = all.slice(0,60).map(s=>{
    const sets = (s.exercises||[]).flatMap(e=>(e.sets||[]).filter(x=>x.done)).length;
    const vol  = volumeByMuscle([s]);
    const top  = Object.entries(vol).sort((a,b)=>b[1]-a[1]).slice(0,3)
      .map(([m])=>MUSCLES[m]?.name).filter(Boolean).join(' · ');
    return `<div class="list-item">
      <div class="ic">${s.where==='school'?'🏫':'🏠'}</div>
      <div class="grow"><div class="nm">${esc(s.title||'Session')}</div>
        <div class="mt">${S.prettyFull(s.date)} · ${sets} sets${top?` · ${esc(top)}`:''}</div></div>
    </div>`;
  }).join('');
  $('#tr-body').innerHTML = `<div class="card">
    <div class="hd"><h3>History</h3><button class="btn xs" id="h-back">Back to today</button></div>
    ${rows || '<p class="faint tiny">Nothing logged yet.</p>'}</div>`;
  document.getElementById('h-back').onclick = ()=>{ draft=null; go('train'); };
}


/* ---------- rest timer ----------
   Three minutes between heavy sets is the difference between set four looking
   like set one and set four falling apart. Nobody counts it honestly, so the
   app counts it. */
function startRest(seconds){
  clearInterval(restTimer);
  let el = document.getElementById('resttimer');
  if(!el){
    el = document.createElement('div');
    el.id = 'resttimer';
    el.innerHTML = '<span class="rt-n num"></span><button class="rt-x" aria-label="Skip rest">Skip</button>';
    document.body.appendChild(el);
    el.querySelector('.rt-x').onclick = stopRest;
  }
  const n = el.querySelector('.rt-n');
  let left = seconds;
  const paint = ()=>{
    const m = Math.floor(left/60), sec = left%60;
    n.textContent = m ? `${m}:${String(sec).padStart(2,'0')}` : `${sec}s`;
    el.classList.toggle('ready', left<=0);
  };
  paint();
  requestAnimationFrame(()=>el.classList.add('on'));
  restTimer = setInterval(()=>{
    left--;
    if(left <= 0){
      clearInterval(restTimer);
      paint();
      n.textContent = 'Go';
      navigator.vibrate?.([24,60,24]);
      setTimeout(stopRest, 4000);
      return;
    }
    paint();
  }, 1000);
}
function stopRest(){
  clearInterval(restTimer);
  const el = document.getElementById('resttimer');
  if(el){ el.classList.remove('on'); setTimeout(()=>el.remove(), 260); }
}
