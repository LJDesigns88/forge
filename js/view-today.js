/* ===== view-today.js ===== */
import * as S from './store.js';
import {planFor, readiness, weekStatus, buildSession, nutritionTargets, proteinVerdict, deloadDue, streakInfo, lockedIn, baselineCoverage, chooseHome} from './program.js';
import {PRIORITY, MUSCLES, volumeByMuscle, volumeByGroup, byId} from './exercises.js';
import {bodyMapMarkup, paintVolume, legend, groupLabel, onRegionTap} from './bodymap.js';
import {meterList} from './charts.js';
import {todayChecklist} from './photos.js';
import {trainsLower} from './workouts.js';
import {parseFood, foodVerdict, addToDay, microReport} from './food.js';

const esc = s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

export async function renderToday(){
  const app = await import('./app.js');
  const {state, $, go, sheet, closeSheet, toast, refresh, openCamera, queueStandard} = app;
  const date = state.date;

  $('#t-day').textContent  = S.dayName(date);
  $('#t-date').textContent = S.prettyFull(date);

  const plan   = planFor(date);
  const daily  = await S.dailyOn(date);
  const ready  = readiness(daily, await S.recentDaily(8));
  const status = await weekStatus(date);
  const done   = await S.sessionsOn(date);
  const nut    = nutritionTargets({weight:state.profile.weightLb, heightIn:state.profile.heightIn, age:state.profile.age});
  const dl     = await deloadDue(date);
  const shots  = await todayChecklist(date, {lower: trainsLower(date, byId)});
  const streak = await streakInfo(date);
  const cov    = baselineCoverage(state.baselines);
  const choice = await chooseHome(date, daily.sessionOverride || null);

  /* ---- streak: the number that says whether he is actually doing this ---- */
  const rColor = ready.score==null ? 'var(--txt-faint)'
    : ready.score>=85?'var(--good)' : ready.score>=70?'var(--warn)' : 'var(--bad)';
  const checkedIn = daily.sleepHours!=null || daily.feltWeak!=null;
  const sessionDone = done.some(x=>(x.exercises||[]).some(e=>(e.sets||[]).some(y=>y.done)));
  const locked = lockedIn(daily, sessionDone, shots.shots.filter(x=>x.have).length, nut);
  const lockedCount = locked.filter(l=>l.ok).length;

  const streakCard = `<div class="card streak ${streak.todayDone?'live':''}">
    <div class="streak-main">
      <div class="streak-n num">${streak.days}</div>
      <div class="streak-side">
        <div class="eyebrow">Day streak</div>
        <div class="tiny faint">${streak.best>streak.days?`Best ${streak.best}`:streak.days?'Your best run':'Starts today'}</div>
      </div>
      <div class="lock-dots" aria-label="${lockedCount} of 4 done today">
        ${locked.map(l=>`<i class="${l.ok?'on':''}" title="${l.label}" data-lk="${l.k}"></i>`).join('')}
      </div>
    </div>
    <div class="week-dots">
      ${streak.last7.map(d=>`<span class="${d.done?'on':''}">${S.dayShort(d.date)[0]}</span>`).join('')}
    </div>
  </div>`;

  /* ---- readiness ---- */
  const readyCard = `<div class="card">
    <div class="hd"><h3>Readiness</h3>
      <button class="btn xs ${checkedIn?'ghost':''}" id="t-checkin">${checkedIn?'Update':'Check in'}</button></div>
    ${checkedIn ? `
      <div class="ring-row">
        <div class="ring">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle class="trk" cx="50" cy="50" r="42"/>
            <circle class="arc" cx="50" cy="50" r="42" stroke="${rColor}"
              stroke-dasharray="263.9" stroke-dashoffset="${(263.9*(1-Math.min(100,ready.score??0)/100)).toFixed(1)}"/>
          </svg>
          <div class="mid" style="color:${rColor}">${esc(ready.display||'—')}</div>
        </div>
        <div class="grow">
          <div style="font-weight:660;font-size:15px">${esc(ready.verdict.split('\u2014')[0].trim())}</div>
          <div class="tiny faint" style="margin-top:3px">${esc(ready.verdict.split('\u2014').slice(1).join('\u2014').trim())}</div>
          ${ready.why?.length?`<div class="tiny faint" style="margin-top:4px">Held down by: ${ready.why.map(esc).join(', ')}</div>`:''}
        </div>
      </div>` : `<p class="muted tiny" style="margin:0">Sleep and how you feel decide how much of tonight's session you actually run.</p>`}
  </div>`;

  /* ---- baselines missing: this is the one thing holding the weights back ---- */
  const baseCard = cov.have < 4 ? `<div class="card nudge" id="t-basecard">
    <div class="hd"><h3>Set your numbers</h3><span class="eyebrow">${cov.have}/${cov.want}</span></div>
    <p class="tiny muted" style="margin:0 0 12px">Until these are in, every weight below is worked back from your
    bodyweight. Enter them once and the whole program calibrates to you.</p>
    <button class="btn primary block" id="t-base">Enter them</button>
  </div>` : '';

  /* ---- deload ---- */
  const deloadCard = dl.due ? `<div class="card warnish">
    <div class="eyebrow" style="color:var(--warn)">Deload week</div>
    <p class="tiny muted" style="margin:6px 0 0">${esc(dl.why)}</p></div>` : '';

  /* ---- today's plan ---- */
  const schoolLogged = done.find(s=>s.where==='school');
  const homeLogged   = done.find(s=>s.where==='home');

  const tplSets = choice?.keptSets || (choice?.tpl ? choice.tpl.blocks.reduce((a,b)=>a+b.sets,0) : plan.home.sets);
  const tplName = choice?.tpl?.name || plan.home.name;
  const tplTag  = choice?.tpl?.tag  || plan.home.tag;
  const tplMins = choice?.keptMins || choice?.tpl?.mins || plan.home.mins;

  const planCard = `<div class="card hero">
    <div class="hd">
      <div class="grow"><h3>${esc(tplName)}</h3>
        <div class="tiny faint">${esc(tplTag)} · ${tplMins} min · ${tplSets} sets</div></div>
      <button class="btn xs ghost" id="t-swap">Swap</button>
    </div>
    <button class="btn primary block" data-start="home" style="margin:4px 0 2px">
      ${homeLogged?'Continue':'Start'}
    </button>
    <p class="tiny faint" style="margin:11px 0 0">${esc(choice?.reason || choice?.tpl?.why || plan.home.why || '')}</p>
    <div class="sep"></div>
    <div class="row between">
      <div class="grow">
        <div style="font-weight:660;font-size:14.5px">School PT</div>
        <div class="tiny faint">${schoolLogged
          ? `Logged — ${(schoolLogged.exercises||[]).length} lifts`
          : 'Log it and tonight rebuilds around it'}</div></div>
      <button class="btn xs ${schoolLogged?'':'primary'}" data-start="school">${schoolLogged?'Edit':'Log'}</button>
    </div>
  </div>`;

  /* ---- photos nudge ---- */
  const preDone  = shots.shots.filter(s=>s.phase==='pre'  && s.have).length;
  const postDone = shots.shots.filter(s=>s.phase==='post' && s.have).length;
  const photoCard = `<div class="card">
    <div class="hd"><h3>Photos</h3>
      <span class="tiny faint num">${preDone}/${shots.need} · ${postDone}/${shots.need}</span></div>
    <div class="row" style="gap:8px">
      <button class="btn sm grow ${preDone?'':'primary'}" data-shoot="pre">Before</button>
      <button class="btn sm grow ${postDone?'':(preDone?'primary':'')}" data-shoot="post">After</button>
    </div>
  </div>`;

  /* ---- week volume ---- */
  const rows = status.rows.filter(r=>r.rank<=2).slice(0,9)
    .map(r=>({label:MUSCLES[r.m]?.name||r.m, value:r.done, target:r.target}));
  const volCard = `<div class="card">
    <div class="hd"><h3>This week's volume</h3>
      <span class="tiny faint">${status.totalSets} working sets</span></div>
    ${meterList(rows)}
    <div class="sep"></div>
    <div id="t-map">${bodyMapMarkup()}</div>
    ${legend('volume')}
    <p class="tiny faint" style="margin:10px 0 0">Tap a region for detail.</p>
  </div>`;

  /* ---- food ---- */
  const pv   = proteinVerdict(daily.protein, nut.protein, nut.proteinFloor);
  const pcol = pv.tone==='good'?'var(--good)':pv.tone==='warn'?'var(--warn)':'var(--txt-dim)';
  const meals  = daily.meals||[];
  const calPct = Math.min(100, ((daily.calories||0)/nut.calories)*100);
  const proPct = Math.min(100, ((daily.protein||0)/nut.protein)*100);
  const foodCard = `<div class="card">
    <div class="hd"><h3>Food</h3>
      <button class="btn xs primary" id="t-food">What I ate</button></div>
    <div class="dual">
      <div>
        <div class="dual-k">Protein</div>
        <div class="dual-v num">${daily.protein??0}<span class="dual-u">/ ${nut.protein} g</span></div>
        <div class="bar"><i style="width:${proPct}%"></i></div>
      </div>
      <div>
        <div class="dual-k">Calories</div>
        <div class="dual-v num">${(daily.calories||0).toLocaleString()}<span class="dual-u">/ ${nut.calories.toLocaleString()}</span></div>
        <div class="bar"><i class="${(daily.calories||0)>nut.calories*1.2?'over':''}" style="width:${calPct}%"></i></div>
      </div>
    </div>
    <p class="tiny" style="margin:11px 0 0;color:${pcol}">${esc(pv.msg)}</p>
    ${(()=>{
      const mr = microReport(daily, state.profile.weightLb);
      if(!mr.length) return '';
      const ultra = daily.novaKnown ? Math.round(100*daily.novaCal/daily.novaKnown) : null;
      const bad = mr.filter(x=>x.state==='short' || x.state==='over');
      return `<details class="more nutr">
        <summary>Nutrients${bad.length?` — ${bad.length} off`:''}${ultra!=null?` · ${ultra}% processed`:''}</summary>
        <div class="nutr-grid">
          ${mr.map(x=>`<div class="nutr-cell ${x.state}">
            <div class="nutr-k">${esc(x.label)}</div>
            <div class="nutr-v num">${x.val}<i>${esc(x.unit)}</i></div>
            <div class="nutr-bar"><i style="width:${Math.min(100,x.pct)}%"></i></div>
            <div class="nutr-t num">${x.limit?'max ':''}${x.target}</div>
          </div>`).join('')}
        </div>
      </details>`;
    })()}
    ${meals.length
      ? `<p class="tiny faint" style="margin:6px 0 0">${meals.length} ${meals.length===1?'entry':'entries'} logged today</p>`
      : `<p class="tiny faint" style="margin:6px 0 0">Tap <strong>What I ate</strong> and describe it in words \u2014 no weighing, no searching a database.</p>`}
  </div>`;

  /* ---- coach note ---- */
  const gaps = status.rows.filter(r=>r.rank===1 && r.gap>4).slice(0,3);
  const coach = `<div class="card">
    <div class="eyebrow">Coach</div>
    <div class="coach">${coachNote({plan, ready, gaps, dl, daily, nut, date})}</div>
  </div>`;

  $('#t-body').innerHTML = streakCard + baseCard + deloadCard + planCard + readyCard
                         + volCard + foodCard + photoCard + coach;

  /* stagger the cards in - 40 ms apart, decorative only, never blocks a tap */
  [...$('#t-body').children].forEach((c,i)=>{
    c.style.animationDelay = Math.min(i*40, 240) + 'ms';
    c.classList.add('rise');
  });

  /* ---- wiring ---- */
  const map = $('#t-map');
  paintVolume(map, volumeByGroup(status.vol), groupTargets());
  onRegionTap(map, async (g,label)=>{
    const ms = Object.entries(PRIORITY).filter(([m])=>MUSCLES[m]?.group===g);
    const lines = ms.map(([m,cfg])=>{
      const r = status.rows.find(x=>x.m===m);
      return `<div class="row between" style="padding:7px 0;border-bottom:1px solid var(--line-soft)">
        <span class="tiny">${MUSCLES[m].name}</span>
        <span class="tiny num" style="font-weight:700">${r?.done??0} / ${cfg.target} sets</span></div>`;
    }).join('');
    const exs = status.sessions.flatMap(s=>(s.exercises||[])
      .filter(e=>{ const ex=byId(e.exId); return ex && Object.keys(ex.m).some(m=>MUSCLES[m]?.group===g); })
      .map(e=>({name:byId(e.exId).name, sets:(e.sets||[]).filter(x=>x.done).length, date:s.date})));
    sheet(`<div class="sheet-hd"><h2>${esc(label)}</h2>
        <button class="btn xs ghost" id="sx">Close</button></div>
      ${lines}
      <h3 style="margin:16px 0 8px;font-size:14px">Hit this week</h3>
      ${exs.length ? exs.map(e=>`<div class="row between" style="padding:6px 0">
          <span class="tiny muted">${esc(e.name)}</span>
          <span class="tiny faint num">${e.sets} sets · ${S.prettyDate(e.date)}</span></div>`).join('')
        : '<p class="tiny faint">Nothing yet this week.</p>'}`);
    document.getElementById('sx').onclick = closeSheet;
  });

  $('#t-checkin')?.addEventListener('click', ()=>openCheckin(app, date, daily));
  $('#t-base')?.addEventListener('click', ()=>go('me', {baselines:true}));
  $('#t-swap')?.addEventListener('click', ()=>{
    const opts = (choice?.options||[]).map(o=>`
      <button class="swap ${o.id===choice.id?'on':''}" data-swap="${o.id}">
        <div class="grow"><div class="swap-n">${esc(o.name)}</div>
          <div class="tiny faint">${esc(o.tag)} · ${o.mins} min · ${o.sets} sets</div></div>
        ${o.id===choice.id?'<span class="tiny" style="color:var(--accent);font-weight:700">Picked</span>':''}
      </button>`).join('');
    sheet(`<div class="sheet-hd"><h2>Tonight's session</h2>
        <button class="btn xs ghost" id="sw-x">Close</button></div>
      <p class="tiny muted" style="margin-top:0">${esc(choice?.reason || '')} Pick whatever you actually want — your call wins.</p>
      ${opts}
      ${daily.sessionOverride?'<button class="btn block ghost" id="sw-auto" style="margin-top:12px">Go back to automatic</button>':''}`);
    document.getElementById('sw-x').onclick = closeSheet;
    document.getElementById('sw-auto')?.addEventListener('click', async ()=>{
      await S.patchDaily(date, {sessionOverride:null});
      closeSheet(); toast('Back to automatic'); refresh();
    });
    document.querySelectorAll('[data-swap]').forEach(b=>b.onclick = async ()=>{
      await S.patchDaily(date, {sessionOverride:b.dataset.swap});
      closeSheet(); toast('Switched'); refresh();
    });
  });
  $('#t-food')?.addEventListener('click', ()=>openFood(app, date, daily, nut));
  document.querySelectorAll('[data-start]').forEach(b=>b.addEventListener('click', ()=>{
    go('train', {where:b.dataset.start});
  }));
  document.querySelectorAll('[data-shoot]').forEach(b=>b.addEventListener('click', ()=>{
    openCamera({queue:queueStandard(b.dataset.shoot), date});
  }));
}

function groupTargets(){
  const out = {};
  for(const [m,cfg] of Object.entries(PRIORITY)){
    const g = MUSCLES[m]?.group; if(!g) continue;
    out[g] = (out[g]||0) + cfg.target;
  }
  return out;
}

function coachNote({plan, ready, gaps, dl, daily, nut, date}){
  const bits = [];
  if(ready.score < 55)
    bits.push(`<strong>Today is a red day.</strong> Walk, stretch, eat, sleep. You are 15 and still growing — the growth happens in recovery, not in grinding a session you have nothing for.`);
  else if(ready.score < 70)
    bits.push(`<strong>Amber.</strong> Run the first two lifts as written and stop there. Leave three reps in the tank on everything.`);
  if(dl.due) bits.push(`You are ${dl.weeks} weeks into hard training. Take this week at about 60% of the sets — that is what lets the next block actually add weight.`);
  if(plan.d===3 || S.dayName(date)==='Thursday')
    bits.push(`Thursday is 100 minutes of lower body plus agility. Nothing heavy at home tonight — abs only. Stacking legs on top of that buys nothing.`);
  if(gaps.length)
    bits.push(`Still short this week on ${gaps.map(g=>MUSCLES[g.m].name.toLowerCase()).join(', ')}. Tonight's session is built to go straight at that.`);
  if(daily.protein!=null && Number(daily.protein) < nut.proteinFloor)
    bits.push(`Protein is the one input holding back everything else. ${nut.protein} g is the number.`);
  if(!bits.length)
    bits.push(`<strong>Green light.</strong> Train it as written, log every set, and take the after photos — the gap between the before and after shots is the whole point.`);
  return bits.slice(0,3).join('<br><br>');
}

/* ---------- check-in sheet ---------- */
function openCheckin(app, date, daily){
  const {sheet, closeSheet, refresh, toast} = app;
  const yn = (k,label,val)=>`<button class="chip ${val?'on':''}" data-flag="${k}">${label}</button>`;
  sheet(`<div class="sheet-hd"><h2>Check in</h2><button class="btn xs ghost" id="ci-x">Close</button></div>
    <div class="grid2">
      <div class="field"><label>Hours slept</label>
        <input class="inp num" id="ci-sleep" type="number" step="0.25" inputmode="decimal" value="${daily.sleepHours??''}" placeholder="7.5"></div>
      <div class="field"><label>Sleep quality 1–5</label>
        <input class="inp num" id="ci-sq" type="number" min="1" max="5" inputmode="numeric" value="${daily.sleepQuality??''}" placeholder="3"></div>
      <div class="field"><label>Bedtime</label>
        <input class="inp" id="ci-bed" type="time" value="${daily.bedtime??''}"></div>
      <div class="field"><label>Wake up</label>
        <input class="inp" id="ci-wake" type="time" value="${daily.waketime??''}"></div>
    </div>
    <div class="field"><label>Anything going on?</label>
      <div class="chips">
        ${yn('feltWeak','Felt weak', daily.feltWeak)}
        ${yn('performedBadly','Performed badly', daily.performedBadly)}
        ${yn('sick','Sick', daily.sick)}
        ${yn('hungryBeforeBed','Hungry before bed', daily.hungryBeforeBed)}
      </div></div>
    <div class="field"><label>Screen time before bed</label>
      <div class="chips">
        ${['none','<30m','30–60m','1h+'].map(v=>
          `<button class="chip ${daily.screenBeforeBed===v?'on':''}" data-screen="${v}">${v}</button>`).join('')}
      </div></div>
    <div class="field"><label>Screen time today (hours)</label>
      <input class="inp num" id="ci-screen" type="number" step="0.5" inputmode="decimal" value="${daily.screenHours??''}" placeholder="4"></div>
    <div class="field"><label>Notes</label>
      <textarea class="inp" id="ci-notes" placeholder="Anything worth remembering">${esc(daily.notes||'')}</textarea></div>
    <button class="btn primary block" id="ci-save">Save</button>`);

  const flags = {...daily};
  document.querySelectorAll('[data-flag]').forEach(b=>b.onclick=()=>{
    const k=b.dataset.flag; flags[k]=!flags[k]; b.classList.toggle('on', !!flags[k]);
  });
  document.querySelectorAll('[data-screen]').forEach(b=>b.onclick=()=>{
    flags.screenBeforeBed = b.dataset.screen;
    document.querySelectorAll('[data-screen]').forEach(x=>x.classList.toggle('on', x===b));
  });
  document.getElementById('ci-x').onclick = closeSheet;
  document.getElementById('ci-save').onclick = async ()=>{
    const g = id=>document.getElementById(id).value;
    await S.patchDaily(date, {
      /* if he filled in bedtime and wake instead of the hours box, work it out */
      sleepHours: g('ci-sleep')!=='' ? Number(g('ci-sleep'))
                 : S.hoursBetweenClock(g('ci-bed'), g('ci-wake')),
      sleepQuality: g('ci-sq')===''?null:Number(g('ci-sq')),
      bedtime: g('ci-bed')||null, waketime: g('ci-wake')||null,
      screenHours: g('ci-screen')===''?null:Number(g('ci-screen')),
      notes: g('ci-notes')||null,
      feltWeak:!!flags.feltWeak, performedBadly:!!flags.performedBadly,
      sick:!!flags.sick, hungryBeforeBed:!!flags.hungryBeforeBed,
      screenBeforeBed: flags.screenBeforeBed||null,
    });
    closeSheet(); toast('Checked in'); refresh();
  };
}

/* ---------- food sheet ---------- */
/* He said he does not want to look at data - he wants to say what he ate and be
   told what to change. So the description box is the primary input and the
   numbers are what the app works out, not what he has to go look up. */
function openFood(app, date, daily, nut){
  const {sheet, closeSheet, refresh, toast} = app;
  const meals = daily.meals||[];

  const mealList = meals.length ? meals.map((m,i)=>`
    <div class="row between" style="padding:9px 0;border-bottom:1px solid var(--line-soft)">
      <div class="grow">
        <div class="tiny" style="font-weight:600">${esc(m.t)}</div>
        <div class="tiny faint num">${m.cal} cal &middot; ${m.p} g protein</div>
      </div>
      <button class="btn xs ghost" data-del="${i}">Remove</button>
    </div>`).join('') : '';

  sheet(`<div class="sheet-hd"><h2>What I ate</h2><button class="btn xs ghost" id="f-x">Close</button></div>

    <div class="field">
      <label>Describe it in your own words</label>
      <textarea class="inp" id="f-desc" rows="3"
        placeholder="3 eggs and 2 toast, chipotle chicken bowl, 2 cups of whole milk, protein shake"></textarea>
    </div>
    <button class="btn primary block" id="f-est">Estimate it</button>
    <div id="f-out"></div>

    <div class="sep"></div>
    <div class="row between" style="margin-bottom:4px">
      <span class="eyebrow">Today so far</span>
      <span class="tiny num" style="font-weight:700">${daily.protein||0} g protein &middot; ${(daily.calories||0).toLocaleString()} cal</span>
    </div>
    ${mealList}
    <div class="chips" style="margin-top:12px">
      ${[['Scoop whey',130,25],['Greek yogurt',150,20],['2 eggs',144,13],['Chicken breast',280,53],['16 oz milk',190,10],['Tuna can',130,29]]
        .map(([n,c,g])=>`<button class="chip" data-quick="${c}|${g}|${n}">${n}</button>`).join('')}
    </div>

    <details class="more">
      <summary>Type the numbers instead</summary>
      <div class="grid2" style="margin-top:12px">
        <div class="field"><label>Protein (g)</label>
          <input class="inp num" id="f-pro" type="number" inputmode="numeric" value="${daily.protein??''}" placeholder="${nut.protein}"></div>
        <div class="field"><label>Calories</label>
          <input class="inp num" id="f-cal" type="number" inputmode="numeric" value="${daily.calories??''}" placeholder="${nut.calories}"></div>
        <div class="field"><label>Water (oz)</label>
          <input class="inp num" id="f-water" type="number" inputmode="numeric" value="${daily.water??''}" placeholder="100"></div>
        <div class="field"><label>Creatine</label>
          <div class="chips" style="padding-top:5px">
            <button class="chip ${daily.creatine?'on':''}" id="f-cre">Took it</button></div></div>
      </div>
      <button class="btn block" id="f-save">Save these numbers</button>
    </details>`);

  const el = id => document.getElementById(id);
  let creatine = !!daily.creatine;
  let parsed = null;

  el('f-x').onclick = closeSheet;
  el('f-cre').onclick = e => { creatine = !creatine; e.target.classList.toggle('on', creatine); };

  /* ---- estimate ---- */
  el('f-est').onclick = ()=>{
    const text = el('f-desc').value.trim();
    if(!text){ toast('Describe what you ate first'); return; }
    parsed = parseFood(text);

    if(!parsed.items.length){
      el('f-out').innerHTML = `<div class="est"><p class="tiny" style="margin:0">
        Nothing in there matched a food I know. Try plainer words &mdash; "chicken and rice",
        "2 eggs", "pizza" &mdash; or type the numbers in below.</p></div>`;
      return;
    }

    const rows = parsed.items.map(i=>`
      <div class="est-row">
        <div class="grow">
          <span class="est-n">${esc(i.name)}</span>
          <span class="est-q num">${esc(fmtQty(i))}</span>
          ${i.clamped?'<span class="est-a">capped</span>':i.assumed?'<span class="est-a">assumed</span>':''}
        </div>
        <span class="num est-m">${i.cal}</span>
        <span class="num est-p">${i.p} g</span>
      </div>`).join('');

    const v = foodVerdict(parsed.totals, nut, parsed.items);

    el('f-out').innerHTML = `<div class="est">
      <div class="est-row hd"><div class="grow"></div><span>cal</span><span>protein</span></div>
      ${rows}
      <div class="est-row tot">
        <div class="grow est-n">This entry</div>
        <span class="num est-m">${parsed.totals.cal}</span>
        <span class="num est-p">${parsed.totals.p} g</span>
      </div>
      ${parsed.unknown.length?`<p class="tiny faint" style="margin:9px 0 0">
        Did not recognise: ${parsed.unknown.map(esc).join(', ')} &mdash; add it by hand below if it mattered.</p>`:''}
      ${(()=>{
        const mi = parsed.totals.micros || {};
        const keys = Object.keys(mi);
        if(!keys.length) return '';
        return `<div class="est-micro">${keys.map(k=>
          `<span><b class="num">${Math.round(mi[k])}</b>${k==='sodium'||k==='potassium'||k==='calcium'||k==='iron'||k==='vitc'?'mg':k==='vitd'?'mcg':'g'} ${k}</span>`
        ).join('')}</div>`;
      })()}
      ${v.map(x=>`<p class="vmsg ${x.tone}">${esc(x.msg)}</p>`).join('')}
      <button class="btn primary block" id="f-add" style="margin-top:4px">Add to today</button>
      <p class="tiny faint" style="margin:8px 0 0;text-align:center">
        Standard portions, not a food scale. Close enough to steer by.</p>
    </div>`;

    el('f-add').onclick = async ()=>{
      const next = addToDay(daily, parsed.totals);
      await S.patchDaily(date, {...next,
        meals:[...(daily.meals||[]),
               {t:text, cal:parsed.totals.cal, p:parsed.totals.p,
                c:parsed.totals.c, f:parsed.totals.f, at:Date.now()}]});
      closeSheet(); toast(`+${parsed.totals.p} g protein`); refresh();
    };
  };

  /* ---- quick adds ---- */
  document.querySelectorAll('[data-quick]').forEach(b=>b.onclick = async ()=>{
    const [c,g,n] = b.dataset.quick.split('|');
    await S.patchDaily(date, {
      protein:(daily.protein||0)+Number(g),
      calories:(daily.calories||0)+Number(c),
      meals:[...(daily.meals||[]), {t:n, cal:Number(c), p:Number(g), c:0, f:0, at:Date.now()}],
    });
    closeSheet(); toast(`+${g} g protein`); refresh();
  });

  /* ---- remove an entry ---- */
  document.querySelectorAll('[data-del]').forEach(b=>b.onclick = async ()=>{
    const i = Number(b.dataset.del), m = meals[i];
    await S.patchDaily(date, {
      protein: Math.max(0, Math.round((daily.protein||0) - m.p)),
      calories: Math.max(0, Math.round((daily.calories||0) - m.cal)),
      meals: meals.filter((_,j)=>j!==i),
    });
    closeSheet(); toast('Removed'); refresh();
  });

  /* ---- manual numbers ---- */
  el('f-save').onclick = async ()=>{
    const g = id=>el(id).value;
    await S.patchDaily(date, {
      protein: g('f-pro')===''?null:Number(g('f-pro')),
      calories: g('f-cal')===''?null:Number(g('f-cal')),
      water: g('f-water')===''?null:Number(g('f-water')),
      creatine,
    });
    closeSheet(); toast('Saved'); refresh();
  };
}

function fmtQty(i){
  const u = i.unitLabel;
  if(/^[0-9]/.test(u)) return i.qty===1 ? u : i.qty + ' × ' + u;
  return i.qty + ' ' + u + (i.qty!==1 && !u.endsWith('s') ? 's' : '');
}
