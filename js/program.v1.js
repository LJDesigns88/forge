/* ===== program.js — adaptive programming engine =====

   Design rules this encodes (and why):

   1. SCHOOL IS THE BASE, HOME FILLS THE GAPS.
      Four coach-run PT sessions a week already cover lower body twice and
      upper twice. The engine does NOT guess what the coach will program —
      it reads what you actually logged, compares it to weekly volume
      targets, and prescribes home work for whatever is still short.

   2. 10-20 SETS PER MUSCLE PER WEEK, spread over >=2 sessions.
      That's the range where hypertrophy research consistently lands, and
      two exposures a week beats one at the same total volume. Priority
      muscles (chest, shoulders, arms) sit at the top of the range.

   3. HOME WORK STAYS OFF THE LEGS.
      Thursday is 100 minutes of lower body plus agility. Stacking heavy
      squats at home on top of that buys nothing and costs recovery.
      Home = upper hypertrophy + abs, which is exactly the priority list.

   4. DOUBLE PROGRESSION.
      Hit the top of the rep range on every set -> add load next time.
      Otherwise add a rep. Simple, self-correcting, hard to stall.

   5. READINESS GATES VOLUME.
      Bad sleep + felt weak + sore drops the session instead of grinding it.
      You are 15 and still growing; recovery is where the growth happens.

   6. DELOAD every 6th week, or earlier if the flags pile up.
*/

import {byId, available, volumeByMuscle, PRIORITY, e1rm, nearestLoad} from './exercises.js';
import {sessionsSorted, weekStart, addDays, daysBetween, parseYmd} from './store.js';

/* ---------- weekly template ---------- */
/* 0=Mon .. 6=Sun */
export const WEEK = [
  {d:0, school:{name:'PT — Lower + agility', focus:'lower'},
        home:{name:'Arms & delts pump', mins:30, slots:['biceps','triceps','side_delts'], style:'pump'}},
  {d:1, school:{name:'PT — Upper', focus:'upper'},
        home:{name:'Abs & rear delts', mins:30, slots:['lower_abs','abs','rear_delts','traps'], style:'pump'}},
  {d:2, school:null,
        home:{name:'Home Upper A — chest & back', mins:70, slots:['chest','lats','triceps','side_delts'], style:'heavy'}},
  {d:3, school:{name:'PT — Lower + agility (100 min)', focus:'lower'},
        home:{name:'Abs only — stay off the legs', mins:20, slots:['lower_abs','obliques'], style:'light'}},
  {d:4, school:{name:'PT — Upper', focus:'upper'},
        home:{name:'Arms & shoulders', mins:35, slots:['biceps','triceps','side_delts','traps'], style:'pump'}},
  {d:5, school:null,
        home:{name:'Home Upper B — shoulders & back', mins:65, slots:['side_delts','lats','mid_back','chest','glutes'], style:'heavy'}},
  {d:6, school:null,
        home:{name:'Flex day — ride, glutes/hams or catch-up', mins:50, slots:['glutes','hams','abs'], style:'light'}},
];

export const dayIdx = dateStr => (parseYmd(dateStr).getDay()+6)%7;
export const planFor = dateStr => WEEK[dayIdx(dateStr)];

/* ---------- readiness ---------- */
/* returns {score 0-100, mult, flags[], verdict} */
export function readiness(d={}){
  let score = 100; const flags = [];
  const sleep = Number(d.sleepHours||0);
  if(sleep && sleep < 6)      { score-=25; flags.push('under 6 h sleep'); }
  else if(sleep && sleep < 7) { score-=12; flags.push('short sleep'); }
  if(d.feltWeak)              { score-=18; flags.push('felt weak'); }
  if(d.performedBadly)        { score-=14; flags.push('performed badly'); }
  if(d.sick)                  { score-=40; flags.push('sick'); }
  const sore = Object.values(d.soreness||{}).filter(v=>v>=2).length;
  if(sore>=3)                 { score-=18; flags.push('sore in '+sore+' areas'); }
  else if(sore>=1)            { score-=7;  flags.push('some soreness'); }
  if(d.protein!=null && Number(d.protein) < 90){ score-=8; flags.push('low protein yesterday'); }
  score = Math.max(10, Math.min(100, score));
  const mult = score>=85?1 : score>=70?0.85 : score>=55?0.65 : 0.4;
  const verdict = score>=85 ? 'Green — train as written'
    : score>=70 ? 'Amber — same lifts, one less set each'
    : score>=55 ? 'Amber — cut to the first two lifts, leave 3 reps in the tank'
    : 'Red — move, stretch, eat, sleep. Lifting today costs more than it buys.';
  return {score, mult, flags, verdict};
}

/* ---------- weekly volume status ---------- */
export async function weekStatus(dateStr){
  const ws = weekStart(dateStr);
  const all = await sessionsSorted();
  const inWeek = all.filter(s=> s.date>=ws && s.date<=addDays(ws,6));
  const vol = volumeByMuscle(inWeek);
  const rows = Object.entries(PRIORITY).map(([m,cfg])=>{
    const done = +(vol[m]||0).toFixed(1);
    return {m, done, target:cfg.target, rank:cfg.rank,
            gap:+(cfg.target-done).toFixed(1),
            pct: Math.min(1.6, done/cfg.target)};
  });
  rows.sort((a,b)=> (a.rank-b.rank) || (b.gap-a.gap));
  return {weekStart:ws, sessions:inWeek, vol, rows,
          totalSets:+Object.values(vol).reduce((a,b)=>a+b,0).toFixed(1)};
}

/* ---------- progression ---------- */
/* history: array of {date, sets:[{weight,reps,done}]} newest last */
export function progressionFor(ex, history, inv, bodyweight){
  const r = progressionCore(ex, history, inv, bodyweight);
  /* A prescription can go stale - history logged on a different bar, or the
     equipment list edited. Never print a weight he physically cannot load. */
  if(ex.load==='weight' && !ex.equip.includes('db')){
    const bar = barFor(ex, inv);
    if(bar && r.weight > 0 && r.weight < bar){
      return {...r, weight:bar,
        reason:`Your ${ex.equip.includes('ezbar')?'curl bar':'bar'} weighs ${bar} lb empty, so that is the floor. Chase reps at ${bar} until it moves easily.`,
        gearWarning:true};
    }
  }
  return r;
}
function progressionCore(ex, history, inv, bodyweight){
  const prev = [...history].reverse().find(h=>(h.sets||[]).some(s=>s.done));
  const [lo,hi] = ex.reps;

  if(!prev){
    // no history — seed a conservative, obviously-doable start
    const seed = seedLoad(ex, inv, bodyweight);
    const warn = dbMismatch(ex, idealDbLoad(ex, bodyweight), seed)
              || barTooHeavy(ex, inv, idealLoad(ex, bodyweight));
    return {weight:seed, reps:lo, sets:defaultSets(ex),
            reason: warn || 'First time — start light and own the form.',
            gearWarning: !!warn, fresh:true};
  }

  const done = (prev.sets||[]).filter(s=>s.done);
  const topW = Math.max(...done.map(s=>Number(s.weight)||0));
  const atTop = done.length>=2 && done.every(s=>Number(s.reps)>=hi);
  const missedLow = done.filter(s=>Number(s.reps)<lo).length>=2;

  if(ex.load==='bw' || ex.load==='time'){
    const topR = Math.max(...done.map(s=>Number(s.reps)||0));
    return atTop
      ? {weight:0, reps:Math.min(hi+4, topR+2), sets:defaultSets(ex), reason:`Cleared ${hi} everywhere — go for ${topR+2}.`}
      : {weight:0, reps:Math.max(lo, topR), sets:defaultSets(ex), reason:`Match or beat ${topR}.`};
  }

  if(ex.load==='bwplus'){
    const addl = topW||0;
    return atTop
      ? {weight:addl+5, reps:lo, sets:defaultSets(ex), reason:`All sets hit ${hi} — add 5 lb and back to ${lo} reps.`}
      : missedLow
      ? {weight:Math.max(0,addl-5), reps:lo, sets:defaultSets(ex), reason:'Dropped below range — back off 5 lb and rebuild.'}
      : {weight:addl, reps:lo, sets:defaultSets(ex), reason:`Same load, chase one more rep per set.`};
  }

  const step = increment(ex, topW, inv);
  if(atTop){
    const want = topW+step;
    const w = ex.equip.includes('db') ? snapDb(want, inv) : nearestLoad(want, barFor(ex,inv), inv);
    if(w<=topW){
      return {weight:topW, reps:hi+2, sets:defaultSets(ex),
              reason:`You maxed the rep range but can't make the next jump with the plates you own — push to ${hi+2} reps instead.`,
              plateLimited:true};
    }
    return {weight:w, reps:lo, sets:defaultSets(ex), reason:`All sets hit ${hi} — up to ${w} lb, back to ${lo} reps.`, up:true};
  }
  if(missedLow){
    const w = Math.max(step, topW-step);
    return {weight:w, reps:lo, sets:defaultSets(ex), reason:'Two sets fell under range — drop a notch and earn it back.', down:true};
  }
  return {weight:topW, reps:Math.min(hi, (Math.min(...done.map(s=>Number(s.reps)))||lo)+1), sets:defaultSets(ex),
          reason:`Hold ${topW} lb and add a rep where you can.`};
}

function defaultSets(ex){
  if(ex.cat==='main')  return 4;
  if(ex.cat==='power') return 5;
  if(ex.cat==='test')  return 3;
  return 3;
}
function barFor(ex, inv){
  if(ex.equip.includes('ezbar')) return inv.ezbarWeight||45;
  if(ex.equip.includes('bar'))   return inv.barWeight||5;
  return 0;
}
function increment(ex, cur, inv){
  if(ex.equip.includes('db')) return 10;            // 25 -> 35 is the only jump he owns
  if(ex.cat==='main') return cur>=135 ? 10 : 5;
  return 5;
}
function snapDb(want, inv){
  const dbs = [...new Set(inv.dbs||[25,35])].sort((a,b)=>a-b);
  let best = dbs[0];
  for(const d of dbs) if(Math.abs(d-want) < Math.abs(best-want)) best = d;
  return best;
}
/* His dumbbells start at 25 lb, which is too heavy for a strict lateral raise
   and too light for pressing. Say so instead of prescribing a weight he can
   only move by cheating.
   Only the genuinely small muscles get the "too heavy" note - a 151 lb kid two
   years into training can curl, fly and goblet-squat a 25 without cheating, so
   warning there would just be noise he learns to ignore. */
const SMALL_MUSCLE = new Set(['side_delts','rear_delts','forearms','lower_abs']);
function primaryOf(ex){ return Object.entries(ex.m).sort((a,b)=>b[1]-a[1])[0][0]; }
function dbMismatch(ex, want, got){
  if(!ex.equip.includes('db') || !want || ex.load!=='weight') return null;
  const off = (got-want)/want;
  if(off > 0.45 && SMALL_MUSCLE.has(primaryOf(ex))) return `Your lightest dumbbell is ${got} lb and this wants about ${Math.round(want)} lb. Use a ${Math.round(want/2.5)*2.5} lb plate instead, or do it one arm at a time slower — do not cheat the 25 up.`;
  if(off < -0.35) return `${got} lb is the heaviest you own and it is lighter than this wants. Slow the lowering to 3 seconds and chase the top of the rep range.`;
  return null;
}
/* his curl bar weighs 45 lb empty. For an isolation lift at 151 lb bodyweight
   that is already past a sensible starting load, so the bar itself becomes the
   limit. Say that out loud instead of calling 45 lb the prescription. */
function barTooHeavy(ex, inv, want){
  if(ex.equip.includes('db') || !want) return null;
  const bar = barFor(ex, inv);
  if(!bar || bar <= want*1.25) return null;
  const which = ex.equip.includes('ezbar') ? 'curl bar' : 'bar';
  return `Your ${which} alone is ${bar} lb and this lift wants about ${want} lb. Run the empty ${which} for the top of the rep range, or swap to one dumbbell, until ${bar} lb stops being the hard part.`;
}
export function idealLoad(ex, bw=150){
  if(ex.load!=='weight') return null;
  if(ex.equip.includes('db')) return idealDbLoad(ex, bw);
  return Math.round(bw*(ex.cat==='main'?0.4:0.18)/5)*5;
}
function seedLoad(ex, inv, bw=150){
  if(ex.load!=='weight') return 0;
  const bar = barFor(ex,inv);
  const frac = ex.cat==='main' ? 0.4 : 0.18;
  const want = Math.max(bar, Math.round(bw*frac/5)*5);
  if(ex.equip.includes('db')) return snapDb(want*0.35, inv);
  return nearestLoad(want, bar, inv);
}
export function idealDbLoad(ex, bw=150){
  if(!ex.equip.includes('db')) return null;
  return Math.round(bw*(ex.cat==='main'?0.4:0.18)*0.35);
}

/* ---------- build a prescribed session ---------- */
export async function buildSession({date, where='home', inv, bodyweight=151, daily={}}){
  const plan   = planFor(date);
  const slot   = where==='home' ? plan.home : plan.school;
  const status = await weekStatus(date);
  const ready  = readiness(daily);
  const pool   = available(inv, where);
  const hist   = await sessionsSorted();

  const gapOf = m => (status.rows.find(r=>r.m===m)?.gap ?? 0);
  const slots  = (slot?.slots||[]).slice().sort((a,b)=>gapOf(b)-gapOf(a));

  /* budget: roughly one lift per 8 minutes, scaled by how recovered you are */
  const budget = Math.max(2, Math.min(7,
    Math.round(((slot?.mins||30)/8) * ready.mult)));

  const picked = [];
  const used   = new Set();
  const perMuscle = {};

  const histFor = e => hist
    .filter(s=>(s.exercises||[]).some(x=>x.exId===e.id))
    .map(s=>({date:s.date, sets:(s.exercises.find(x=>x.exId===e.id)||{}).sets||[]}))
    .reverse();

  /* two lifts count as the same movement if they hit the same primary muscle
     off the same equipment — a barbell curl and an EZ-bar curl are one slot,
     not two, and pairing them wastes a session */
  const sig = e => `${Object.entries(e.m).sort((a,b)=>b[1]-a[1])[0][0]}|${[...e.equip].sort().join()}`;

  const candidatesFor = m => pool
    .filter(e => e.m[m] >= 0.8 && !used.has(e.id))
    .sort((a,b)=>{
      /* 1. how directly does it hit the muscle we're here for */
      if(b.m[m] !== a.m[m]) return b.m[m] - a.m[m];
      /* 2. heavy days lead with compounds, pump days lead with isolation */
      const ac = a.cat==='main'?0:1, bc = b.cat==='main'?0:1;
      if(ac!==bc) return slot.style==='heavy' ? ac-bc : bc-ac;
      /* 3. heavy days reward lifts that pay into more muscles; pump days
            want the cleanest isolation instead */
      const an = Object.keys(a.m).length, bn = Object.keys(b.m).length;
      if(an!==bn) return slot.style==='heavy' ? bn-an : an-bn;
      /* 4. a loadable lift beats a carry or a timed hold for a working set */
      return (a.load==='weight'?0:1) - (b.load==='weight'?0:1);
    });

  const take = (e, m) => {
    used.add(e.id);
    (perMuscle[m] ||= []).push(sig(e));
    picked.push({ex:e, target:m, ...progressionFor(e, histFor(e), inv, bodyweight)});
  };

  /* pass 1 — every slot in the day gets at least one lift */
  for(const m of slots){
    if(picked.length>=budget) break;
    const e = candidatesFor(m)[0];
    if(e) take(e, m);
  }
  /* pass 2 — spend what's left on the biggest gaps, never on a repeat movement */
  for(const m of slots){
    if(picked.length>=budget) break;
    if(gapOf(m) < 6) continue;
    const seen = perMuscle[m]||[];
    const e = candidatesFor(m).find(c=>!seen.includes(sig(c)));
    if(e) take(e, m);
  }

  return {
    date, where, title: slot?.name || 'Open session',
    mins: slot?.mins||30, style: slot?.style||'pump',
    readiness: ready, status, items: picked,
    deload: await deloadDue(date),
  };
}

/* ---------- deload ---------- */
export async function deloadDue(dateStr){
  const all = await sessionsSorted();
  const trained = all.filter(s=>(s.exercises||[]).some(e=>(e.sets||[]).some(x=>x.done)));
  if(!trained.length) return {due:false, weeks:0};
  const first = trained[trained.length-1].date;
  const weeks = Math.floor(daysBetween(first, dateStr)/7)+1;
  const lastDeload = all.find(s=>s.deload);
  const sinceDeload = lastDeload ? Math.floor(daysBetween(lastDeload.date, dateStr)/7) : weeks;
  return {due: sinceDeload>=6, weeks:sinceDeload,
          why: sinceDeload>=6 ? 'Six hard weeks in — take one easy week at ~60% of the sets. You grow on the back of it.' : ''};
}

/* ---------- nutrition targets ---------- */
/* 15 y/o, 5'8", ~151 lb, trains 5-6x/week.
   He is still growing AND wants chest/shoulders/arms bigger AND wants abs.
   The resolution is a small surplus with high protein, not a deficit:
   leanness arrives through adding muscle and time, not through cutting at 15. */
export function nutritionTargets({weight=151, heightIn=68, age=15, activity=1.7}={}){
  const kg = weight/2.2046, cm = heightIn*2.54;
  const bmr = 10*kg + 6.25*cm - 5*age + 5;        // Mifflin-St Jeor
  const tdee = Math.round(bmr*activity);
  const protein = Math.round(weight*0.9);          // ~0.8-1.0 g/lb covers the evidence
  return {
    tdee,
    calories: Math.round(tdee+150),                 // small surplus, ~0.3 lb/wk
    protein,
    proteinFloor: Math.round(weight*0.7),
    carbs: Math.round((tdee+150)*0.45/4),
    fat:   Math.round((tdee+150)*0.27/9),
    note:'Small surplus on purpose. At 15 and still growing, cutting to chase abs costs you the chest, shoulders and arms you said you want first.',
  };
}

export function proteinVerdict(got, target, floor){
  if(got==null) return {tone:'faint', msg:'No protein logged yet today.'};
  const g = Number(got);
  if(g >= target) return {tone:'good', msg:`${g} g — that's the target hit. Good.`};
  if(g >= floor)  return {tone:'ok',   msg:`${g} g. Under ${target} but above the floor. One more scoop or a cup of Greek yogurt closes it.`};
  return {tone:'warn', msg:`${g} g is low. That's the one input that actually holds back the work you did today — aim for ${target}.`};
}
