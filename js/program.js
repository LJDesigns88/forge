import {sessionFor, trimForReadiness, overrideRed, SESSIONS, LIBRARY, PATTERN, patternOf, WEEK as PROGRAM_WEEK} from './workouts.js';
/* ===== program.js — adaptive programming engine =====

   Design rules this encodes (and why):

   1. THE PROGRAM IS WRITTEN, NOT GENERATED.
      workouts.js holds six real sessions with the exercise, its order, the
      set count, the rest and the rep range all decided in advance. The engine
      only decides the weight. School PT stays coach-run and gets logged, and
      the weekly readout compares what the program plans against what got done.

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

import {byId, available, volumeByMuscle, PRIORITY, MUSCLES, e1rm, nearestLoad} from './exercises.js';
import {sessionsSorted, weekStart, addDays, daysBetween, parseYmd} from './store.js';

/* ---------- weekly template ---------- */
/* 0=Mon .. 6=Sun */
/* The week now lives in workouts.js. planFor keeps the old shape so the views
   don't care where it came from. */
export const planFor = dateStr => {
  const row = sessionFor(dateStr);
  const sess = row.session;
  return {d: row.d, school: row.school,
          home: {id:sess.id, name:sess.name, tag:sess.tag, mins:sess.mins,
                 why:sess.why, lifts:sess.blocks.length,
                 sets:sess.blocks.reduce((a,b)=>a+b.sets,0)}};
};

/* ---------- readiness ---------- */
/* returns {score 0-100, mult, flags[], verdict} */
/* ---------- readiness ----------
   Rebuilt from the evidence rather than patched. The old version started at
   100 and subtracted, which meant any input it could not read scored as a
   perfect night. This one scores each factor it actually knows, averages only
   those, and refuses to produce a number at all when it knows nothing.

   AASM 2016 (Paruthi et al.) puts 13-18 year olds at 8-10 h; this targets 9
   and treats 8 as the floor. Five hours scores 30, not 75.

   Three rules that make the old bug class unrepresentable:
     1. null / '' / NaN are NOT zero. Never Number(x||0) on an input.
     2. An unknown factor contributes nothing - it is excluded from the mean
        and it lowers coverage, which caps how green the day can read.
     3. Nothing known at all returns score null, and the session runs as
        written. Absence of a measurement is not a measurement.                */

const SLEEP_TARGET = 9.0, SLEEP_FLOOR = 8.0, BED_EFFICIENCY = 0.90;

const isNum = v => v != null && v !== '' && !Number.isNaN(Number(v));

function curve(x, pts){
  if(x <= pts[0][0]) return pts[0][1];
  if(x >= pts[pts.length-1][0]) return pts[pts.length-1][1];
  for(let i=0;i<pts.length-1;i++){
    const [x0,y0] = pts[i], [x1,y1] = pts[i+1];
    if(x >= x0 && x <= x1){
      const t = (x1===x0) ? 0 : (x - x0)/(x1 - x0);
      return y0 + t*(y1 - y0);
    }
  }
  return pts[pts.length-1][1];
}
const clamp = (v,lo,hi)=>Math.max(lo, Math.min(hi, v));
const F = (key,label,weight,score,conf=1)=>({key,label,weight,score:clamp(score,0,100),known:true,conf});
const UNK = (key,label,weight)=>({key,label,weight,score:null,known:false,conf:0});

/* Bed and wake are real data. The app stores them as `waketime` (lowercase),
   so read that; accept wakeTime as an alias in case it ever changes. */
export function deriveSleep(d={}){
  if(isNum(d.sleepHours) && Number(d.sleepHours) > 0)
    return {hours:clamp(Number(d.sleepHours),0,14), known:true, source:'entered', conf:1};

  const wake = d.waketime || d.wakeTime;
  if(d.bedtime && wake){
    const mins = t => {
      const m = /^(\d{1,2}):(\d{2})$/.exec(String(t).trim());
      if(!m) return null;
      const h = Number(m[1]), mi = Number(m[2]);
      return (h>=0&&h<24&&mi>=0&&mi<60) ? h*60+mi : null;
    };
    const b = mins(d.bedtime), w = mins(wake);
    if(b!=null && w!=null){
      const inBedMin = ((w - b) + 1440) % 1440;
      /* a typo is missing data, not a zero-hour night */
      if(inBedMin >= 60 && inBedMin <= 16*60){
        let asleep = (inBedMin/60) * BED_EFFICIENCY;
        if(isNum(d.wakeCount)) asleep -= Math.min(1, 0.15*Number(d.wakeCount));
        return {hours:Math.max(0,asleep), known:true, source:'derived', conf:0.85};
      }
    }
  }
  return {hours:null, known:false, source:'missing', conf:0};
}

function buildFactors(d, history, targetMuscles){
  const out = [];
  const sleep = deriveSleep(d);

  out.push(sleep.known
    ? F('sleepDuration','Sleep last night',0.28,
        curve(sleep.hours,[[3,5],[4,15],[5,30],[6,50],[7,72],[8,92],[9,100],[10,100],[11.5,92]]),
        sleep.conf)
    : UNK('sleepDuration','Sleep last night',0.28));

  /* 7-day debt, pro-rated over the nights actually logged */
  const nights = (history||[])
    .map(h=>deriveSleep(h)).filter(x=>x.known).slice(-7);
  if(nights.length >= 3){
    let debt = nights.reduce((a,n)=>a + Math.max(0, SLEEP_TARGET - n.hours), 0);
    debt = debt * (7/nights.length);
    out.push(F('sleepDebt7d','7-day sleep debt',0.10,
      curve(debt,[[0,100],[3,92],[7,75],[12,55],[18,35],[25,20]])));
  }else out.push(UNK('sleepDebt7d','7-day sleep debt',0.10));

  out.push(isNum(d.sleepQuality)
    ? F('sleepQuality','How well you slept',0.08,
        ({1:100,2:85,3:65,4:42,5:25})[clamp(Math.round(Number(d.sleepQuality)),1,5)])
    : UNK('sleepQuality','How well you slept',0.08));

  /* a reported zero is data; never-asked is not */
  const soreMap = d.soreness || {};
  const soreVals = Object.values(soreMap).map(Number).filter(v=>!Number.isNaN(v));
  if(d.sorenessReported === true || soreVals.length){
    const band = v => v<=0 ? 100 : ({1:96,2:85,3:65,4:42,5:25})[clamp(Math.round(v),1,5)];
    const worst = soreVals.length ? Math.max(...soreVals) : 0;
    const tgt = (targetMuscles && targetMuscles.length)
      ? Math.max(0, ...targetMuscles.map(m=>Number(soreMap[m])||0)) : worst;
    const mean = soreVals.length ? soreVals.map(band).reduce((a,b)=>a+b,0)/soreVals.length : 100;
    out.push(F('soreness','Soreness',0.14, 0.65*band(tgt) + 0.35*mean));
  }else out.push(UNK('soreness','Soreness',0.14));

  let sev = isNum(d.illnessSeverity) ? clamp(Math.round(Number(d.illnessSeverity)),0,3)
          : d.fever ? 3 : d.sick === true ? 2 : d.sick === false ? 0 : null;
  out.push(sev != null
    ? F('illness','Feeling sick',0.12, ({0:100,1:70,2:45,3:10})[sev])
    : UNK('illness','Feeling sick',0.12));

  let e = isNum(d.energy) ? ({1:25,2:48,3:70,4:88,5:100})[clamp(Math.round(Number(d.energy)),1,5)]
        : d.feltWeak === true ? 48 : d.feltWeak === false ? 82 : null;
  if(e != null){
    if(d.performedBadly) e = Math.max(20, e-8);
    out.push(F('energy','Energy',0.13,e));
  }else out.push(UNK('energy','Energy',0.13));

  const y = (history||[])[ (history||[]).length-1 ];
  let srpe = null, sconf = 1;
  if(y && isNum(y.sessionRpe) && isNum(y.sessionMinutes)){ srpe = Number(y.sessionRpe)*Number(y.sessionMinutes); }
  else if(isNum(d.prevSrpe)) { srpe = Number(d.prevSrpe); sconf = 0.6; }
  out.push(srpe != null
    ? F('prevDayLoad',"Yesterday's load",0.10,
        curve(srpe,[[0,100],[200,100],[350,92],[500,80],[700,65],[900,50],[1200,35]]), sconf)
    : UNK('prevDayLoad',"Yesterday's load",0.10));

  if(isNum(d.protein)){
    let n = curve(Number(d.protein),[[40,45],[70,65],[90,80],[110,96],[135,100],[200,100]]);
    if(isNum(d.calories) && Number(d.calories) < 2200) n -= 12;   /* under-fuelling is a penalty */
    out.push(F('nutrition','Fuel and protein',0.05,n));
  }else out.push(UNK('nutrition','Fuel and protein',0.05));

  return {factors:out, sleep};
}

export function readiness(d={}, history=[], targetMuscles=null){
  const {factors, sleep} = buildFactors(d, history, targetMuscles);
  const known = factors.filter(f=>f.known);
  const totalW = factors.reduce((a,f)=>a+f.weight,0);
  const coverage = known.reduce((a,f)=>a+f.weight,0) / (totalW||1);

  /* nothing known: there is no score, and the session runs as written */
  if(!known.length || coverage < 0.15){
    return {score:null, display:'—', state:'unchecked', mult:1, confidence:'none',
            coverage, flags:['not checked in'], factors, why:[],
            verdict:"No check-in yet, so there's no readiness number. Log sleep and how you feel — twenty seconds — and this fills in. Until then today runs exactly as programmed."};
  }

  const wsum = known.reduce((a,f)=>a + f.weight*f.conf, 0);
  let base = known.reduce((a,f)=>a + f.score*f.weight*f.conf, 0) / (wsum||1);

  /* hard gates — a weighted average dilutes a catastrophe */
  let gate = 100; const flags = [];
  if(d.fever || (isNum(d.illnessSeverity) && Number(d.illnessSeverity) >= 3)){
    gate = Math.min(gate,25); flags.push('fever — do not train');
  }else if((isNum(d.illnessSeverity) && Number(d.illnessSeverity)===2) || d.sick===true){
    gate = Math.min(gate,45); flags.push('sick below the neck');
  }
  if(d.sharpPain){ gate = Math.min(gate,35); flags.push('sharp pain — get it looked at'); }
  if(sleep.known && sleep.hours < 5){ gate = Math.min(gate,45); flags.push('under 5 h sleep'); }
  else if(sleep.known && sleep.hours < 6){ gate = Math.min(gate,62); flags.push('under 6 h sleep'); }
  else if(sleep.known && sleep.hours < SLEEP_FLOOR){ flags.push('under 8 h — below the minimum for your age'); }
  const soreVals = Object.values(d.soreness||{}).map(Number).filter(v=>!Number.isNaN(v));
  if(soreVals.some(v=>v>=5) || soreVals.filter(v=>v>=4).length >= 3){
    gate = Math.min(gate,65); flags.push('heavy soreness');
  }
  let score = Math.min(base, gate);

  /* can't claim green on thin data */
  let cap = coverage >= 0.75 ? 100 : coverage >= 0.40 ? 88 : 80;
  if(!sleep.known){ cap = Math.min(cap,80); flags.push('sleep not logged'); }
  score = Math.round(clamp(Math.min(score, cap), 5, 100));

  const confidence = coverage >= 0.75 ? 'high' : coverage >= 0.40 ? 'medium' : 'low';
  const mult = score>=85 ? 1 : score>=70 ? 0.85 : score>=55 ? 0.65 : 0.4;
  const verdict = score>=85 ? 'Green — train as written.'
    : score>=70 ? 'Amber — same lifts, drop one set each.'
    : score>=55 ? 'Amber — first two lifts only, leave 3 reps in the tank.'
    : 'Red — move, stretch, eat, sleep. Lifting today costs more than it buys.';

  const why = known.filter(f=>f.score < 80)
    .sort((a,b)=>((100-b.score)*b.weight)-((100-a.score)*a.weight))
    .slice(0,2).map(f=>f.label);

  return {score, display:String(score), state:'scored', mult, confidence,
          coverage, flags, verdict, factors, why};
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
export function dbMismatch(ex, want, got){
  if(!ex.equip.includes('db') || !want || ex.load!=='weight') return null;
  const off = (got-want)/want;
  if(off > 0.45 && SMALL_MUSCLE.has(primaryOf(ex))) return `Your lightest dumbbell is ${got} lb and this wants about ${Math.round(want)} lb. Use a ${Math.round(want/2.5)*2.5} lb plate instead, or do it one arm at a time slower — do not cheat the 25 up.`;
  if(off < -0.35) return `${got} lb is the heaviest you own and it is lighter than this wants. Slow the lowering to 3 seconds and chase the top of the rep range.`;
  return null;
}
/* his curl bar weighs 45 lb empty. For an isolation lift at 151 lb bodyweight
   that is already past a sensible starting load, so the bar itself becomes the
   limit. Say that out loud instead of calling 45 lb the prescription. */
export function barTooHeavy(ex, inv, want){
  if(ex.equip.includes('db') || !want) return null;
  const bar = barFor(ex, inv);
  if(!bar || bar <= want*1.25) return null;
  const which = ex.equip.includes('ezbar') ? 'curl bar' : 'bar';
  return `Your ${which} alone is ${bar} lb and this lift wants about ${want} lb. Run the empty ${which} for the top of the rep range, or swap to one dumbbell, until ${bar} lb stops being the hard part.`;
}
/* ---------- baselines ----------
   A tested max tells us far more than bodyweight can. Epley gives the 1RM
   estimate; the percentage comes from the reps the block asks for. Everything
   is snapped to a load his plates can actually build. */
export function epley1RM(weight, reps){
  const w = Number(weight), r = Number(reps);
  if(!Number.isFinite(w) || !Number.isFinite(r) || w <= 0 || r <= 0) return 0;
  return Math.round(w * (1 + Math.min(r, 30)/30));
}
const PCT = [[1,1],[2,.95],[3,.93],[4,.90],[5,.87],[6,.85],[7,.83],[8,.80],[9,.78],
  [10,.75],[11,.73],[12,.71],[13,.69],[14,.67],[15,.65],[16,.63],[18,.60],[20,.58],[25,.52]];
export function pctForReps(r){
  for(const [k,v] of PCT) if(r <= k) return v;
  return .5;
}
/* which tested lift stands in for which exercise, and at what fraction of it */
export const BASELINE_MAP = {
  bb_bench:['bench',1], db_bench:['bench',.38], cgbp:['bench',.78], pec_deck:['bench',.33],
  db_fly_inc:['bench',.28], bb_row:['bench',.72], pendlay:['bench',.68], db_row:['bench',.32],
  weighted_crunch:['bench',.15],
  bb_incline:['incline',1], db_incline:['incline',.38],
  ohp:['ohp',1], db_ohp:['ohp',.36], arnold:['ohp',.32], front_raise:['ohp',.18],
  lat_raise:['ohp',.14], lat_raise_plate:['ohp',.14], upright_row:['ohp',.45], rear_fly:['ohp',.12],
  bb_curl:['curl',1], ez_curl:['curl',1], preacher_curl:['curl',.82], db_curl:['curl',.42],
  hammer_curl:['curl',.45], incline_curl:['curl',.36], conc_curl:['curl',.38],
  skull:['curl',.75], oh_ext:['curl',.55], kickback:['curl',.22], wrist_curl:['curl',.3],
  shrug:['deadlift',.55], db_shrug:['deadlift',.22],
  rdl:['rdl',1], db_rdl:['rdl',.35],
  back_squat:['squat',1], front_squat:['front_squat',1], hip_thrust:['squat',.75],
  bulgarian:['squat',.22], goblet:['squat',.28], lunge:['squat',.2], calf_raise:['squat',.4],
};
/* the Me screen stores tested numbers in the prs store keyed by exercise id;
   the engine wants them keyed by the lift they stand in for */
export const BASELINE_KEY = {
  bb_bench:'bench', bb_incline:'incline', back_squat:'squat', front_squat:'front_squat',
  deadlift:'deadlift', rdl:'rdl', ohp:'ohp', bb_curl:'curl', clean:'clean',
  pullup:'pullup', vert_test:'vert', dash10:'dash10',
};
export function prsToBaselines(prs=[]){
  const out = {};
  for(const r of prs){
    const k = BASELINE_KEY[r.exId];
    if(k && (r.weight || r.reps)) out[k] = {weight:Number(r.weight)||0, reps:Number(r.reps)||0, e1rm:r.e1rm};
  }
  return out;
}
export function baselineCoverage(baselines={}){
  const want = ['bench','incline','squat','front_squat','deadlift','rdl','ohp','curl'];
  const have = want.filter(k=>baselines[k]?.weight);
  return {have:have.length, want:want.length, missing:want.filter(k=>!baselines[k]?.weight)};
}

export function loadFromBaselines(ex, baselines, reps, inv){
  const map = BASELINE_MAP[ex.id]; if(!map) return null;
  const [lift, frac] = map;
  const b = baselines?.[lift];
  if(!b || !b.weight || !frac) return null;
  const target = epley1RM(b.weight, b.reps || 1) * frac * pctForReps(reps);
  if(target <= 0) return null;
  if(ex.equip.includes('db')) return snapDb(target, inv);
  const bar = barFor(ex, inv);
  return nearestLoad(Math.max(bar, target), bar, inv);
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

/* ---------- pick tonight's session from what actually happened ----------
   The weekday no longer decides anything. The coach programs PT however he
   likes, Levi logs it, and this reads three things:
     - what PT already did TODAY (don't train it again tonight)
     - what the WEEK is still short of (go at the biggest gap)
     - what he did at home the last two days (don't repeat himself)
   and scores every session in the library against them.                     */
export async function chooseHome(dateStr, override=null){
  const all      = await sessionsSorted();
  const schoolToday = all.filter(s=>s.date===dateStr && s.where==='school');
  const todayVol = volumeByMuscle(schoolToday);
  const status   = await weekStatus(dateStr);
  const gapOf    = m => status.rows.find(r=>r.m===m)?.gap ?? 0;

  /* patterns PT already hit hard today */
  const patToday = {};
  for(const sess of schoolToday)
    for(const e of (sess.exercises||[])){
      const pat = patternOf(e.exId); if(!pat) continue;
      patToday[pat] = (patToday[pat]||0) + (e.sets||[]).filter(x=>x.done).length;
    }
  const heavyPatterns = new Set(Object.entries(patToday).filter(([,n])=>n>=3).map(([k])=>k));

  /* how beaten up are the legs after today */
  const lowerToday = ['quads','glutes','hams'].reduce((a,m)=>a+(todayVol[m]||0),0);

  const recentHome = all.filter(s=>s.where==='home' && s.date<dateStr)
    .slice(-2).map(s=>s.tpl).filter(Boolean);

  /* Home exists to cover what PT does not. PT owns the lower body - cleans,
     front squats, pulls, RDLs twice a week - so a glute gap is not a reason to
     spend his one home session on glutes. Muscles PT owns count for a third of
     what the ones it never touches do, and his stated priorities (chest,
     delts, arms) count for more again. */
  const OWN  = m => PRIORITY[m]?.school ? 0.35 : 1;
  const RANK = m => PRIORITY[m]?.rank === 1 ? 1.35 : PRIORITY[m]?.rank === 2 ? 1 : 0.8;

  const scored = LIBRARY.map(id=>{
    const tpl = SESSIONS[id]; if(!tpl) return null;
    let score = 0, clash = 0;
    for(const b of tpl.blocks){
      const ex = byId(b.ex); if(!ex) continue;
      for(const [m,w] of Object.entries(ex.m)){
        const g = gapOf(m);
        const weight = OWN(m) * RANK(m);
        score += b.sets * w * weight * (g > 0 ? Math.min(g, 12) : -3);
        /* PT's upper work is low volume and does not leave him sore, so having
           benched at school is a reason to pick a different movement tonight,
           not a reason to go train legs instead */
        score -= b.sets * w * (todayVol[m] || 0) * 0.8;
      }
      if(heavyPatterns.has(patternOf(b.ex))) clash += b.sets;
    }
    score -= clash * 4;
    if(recentHome.includes(id)) score -= 45;                    /* vary it */
    if(lowerToday >= 6 && ['glutes_core','arms_legs'].includes(id)) score -= 70;
    return {id, tpl, score:Math.round(score), clash};
  }).filter(Boolean).sort((a,b)=>b.score-a.score);

  /* his call beats the engine's, always */
  const forced = override && scored.find(x=>x.id===override);
  const pick = forced || scored[0];
  pick.forced = !!forced;
  const kept = pick.tpl.blocks.filter(b=>!heavyPatterns.has(patternOf(b.ex)));
  const useKept = kept.length >= 3;
  pick.keptBlocks = useKept ? kept : pick.tpl.blocks;
  pick.keptSets   = pick.keptBlocks.reduce((a,b)=>a+b.sets,0);
  const allSets   = pick.tpl.blocks.reduce((a,b)=>a+b.sets,0) || 1;
  pick.keptMins   = Math.max(15, Math.round(pick.tpl.mins * pick.keptSets / allSets));
  pick.skipped    = useKept
    ? pick.tpl.blocks.filter(b=>heavyPatterns.has(patternOf(b.ex))).map(b=>byId(b.ex)?.name||b.ex)
    : [];
  const why = [];
  if(schoolToday.length){
    const did = Object.entries(patToday).filter(([,n])=>n>=2)
      .map(([k])=>k.replace(/_/g,' ')).slice(0,3);
    if(did.length) why.push(`PT did ${did.join(', ')} today`);
  }
  const topGaps = status.rows.filter(r=>!PRIORITY[r.m]?.school && r.gap>3)
    .slice(0,3).map(r=>MUSCLE_LABEL(r.m));
  if(topGaps.length) why.push(`this week is short on ${topGaps.join(', ')}`);

  return {...pick, heavyPatterns, lowerToday, schoolLogged:schoolToday.length>0,
          reason: pick.forced
            ? 'You picked this one.'
            : (why.length ? why.join(', ') + ' — so tonight is ' + pick.tpl.name.toLowerCase() + '.' : null),
          options: scored.map(x=>({id:x.id, name:x.tpl.name, tag:x.tpl.tag, mins:x.tpl.mins,
                                   sets:x.tpl.blocks.reduce((a,b)=>a+b.sets,0), score:x.score})),
          ranked: scored.slice(0,4)};
}
const MUSCLE_LABEL = m => (MUSCLES[m]?.name || m).toLowerCase();

/* ---------- build a prescribed session ---------- */
/* Home sessions come straight out of workouts.js: lifts, order, set counts and
   rest are written down. The engine supplies the weight - from his tested
   baselines when he has entered them, from his own history once he has some,
   and shifted by the correction he sets himself when a prescription lands too
   heavy or too light. School PT stays open, because the coach programs it. */
async function recentDailyFor(date){
  try{ const {recentDaily} = await import('./store.js'); return await recentDaily(8); }
  catch{ return []; }
}
export async function buildSession({date, where='home', inv, bodyweight=151, daily={}, baselines={}, adjust={}}){
  const day    = sessionFor(date);
  const status = await weekStatus(date);
  const ready  = readiness(daily, await recentDailyFor(date));
  const hist   = await sessionsSorted();

  if(where === 'school'){
    return {date, where, id:'school', title:'School PT', tag:'Coach-run',
            why:'Log what the coach actually gave you. Tonight\'s home session is built from it.',
            mins:45, items:[], open:true,
            readiness:ready, status, deload: await deloadDue(date)};
  }

  const choice = await chooseHome(date, daily?.sessionOverride || null);
  const sess   = choice?.tpl || day.session;
  const histFor = e => hist
    .filter(x=>(x.exercises||[]).some(y=>y.exId===e.id))
    .map(x=>({date:x.date, sets:(x.exercises.find(y=>y.exId===e.id)||{}).sets||[]}))
    .reverse();

  /* if PT already did this exact pattern today, doing it again tonight is just
     fatigue - drop it and say why rather than silently leaving it in */
  const dropped = [];
  const notToday = sess.blocks.filter(b=>{
    if(choice?.heavyPatterns?.has(patternOf(b.ex))){
      dropped.push(byId(b.ex)?.name || b.ex);
      return false;
    }
    return true;
  });
  let trimmed = trimForReadiness(notToday.length>=3 ? notToday : sess.blocks, ready.score);
  if(trimmed.red && daily?.trainAnyway)
    trimmed = overrideRed(notToday.length>=3 ? notToday : sess.blocks);
  const {blocks, cut, msg} = trimmed;

  const items = blocks.map(b=>{
    const ex = byId(b.ex);
    if(!ex) return null;
    const midReps = Math.round((ex.reps[0]+ex.reps[1])/2);
    const prog    = progressionFor(ex, histFor(ex), inv, bodyweight);

    let weight = prog.weight, reason = prog.reason, warn = !!prog.gearWarning;

    /* with no history, a tested baseline beats a bodyweight guess every time */
    if(prog.fresh){
      const fromBase = loadFromBaselines(ex, baselines, midReps, inv);
      if(fromBase != null && fromBase > 0){
        weight = fromBase;
        reason = `From your tested numbers — about ${Math.round(100*pctForReps(midReps))}% of what this lift should handle at ${ex.reps[0]}–${ex.reps[1]} reps.`;
        /* the baseline can still land on a weight he does not own - the
           dumbbell and bar checks have to run again against it */
        const map  = BASELINE_MAP[ex.id];
        const want = map && baselines[map[0]]?.weight
          ? epley1RM(baselines[map[0]].weight, baselines[map[0]].reps||1) * map[1] * pctForReps(midReps)
          : null;
        const gear = dbMismatch(ex, want, fromBase) || barTooHeavy(ex, inv, want && Math.round(want));
        if(gear){ reason = gear; warn = true; } else { warn = false; }
      }
    }

    /* his own correction: "too heavy" moves this lift down from here on */
    const adj = Number(adjust?.[ex.id]) || 0;
    if(adj && weight > 0){
      const bar  = ex.equip.includes('db') ? 0 : barFor(ex, inv);
      const want = weight * (1 + adj);
      weight = ex.equip.includes('db') ? snapDb(want, inv)
                                       : nearestLoad(Math.max(bar, want), bar, inv);
      reason += ` Shifted ${adj>0?'up':'down'} ${Math.abs(Math.round(adj*100))}% — you said the last one was too ${adj>0?'easy':'heavy'}.`;
    }

    return {ex, target:Object.entries(ex.m).sort((a,b)=>b[1]-a[1])[0][0],
            ...prog, weight, reason, gearWarning:warn,
            sets:b.sets, rest:b.rest, rir:b.rir, coach:b.note, superset:b.superset||null};
  }).filter(Boolean);

  return {
    date, where, id:sess.id, tpl:sess.id, title:sess.name, tag:sess.tag,
    why: choice?.reason || sess.why,
    rationale: sess.why,
    mins:sess.mins, items, readiness:ready, status,
    trimmed:cut, trimMsg:msg, red:!!trimmed.red, overridden:!!trimmed.overridden,
    dropped, schoolLogged: !!choice?.schoolLogged,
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
  /* a cleared or mistyped profile field must never turn the Food card into NaN */
  const clamp = (v,lo,hi,dflt)=>{ const n=Number(v); return Number.isFinite(n) && n>0 ? Math.min(hi,Math.max(lo,n)) : dflt; };
  weight   = clamp(weight,   60, 400, 151);
  heightIn = clamp(heightIn, 40,  90,  68);
  age      = clamp(age,      10,  25,  15);
  activity = clamp(activity, 1.2, 2.2, 1.7);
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


/* ---------- streak ----------
   One number that says whether he is actually doing this. A day counts when a
   session has at least one completed set. Today does not break the streak
   until the day is over, because he may not have trained yet. */
export async function streakInfo(dateStr){
  const all  = await sessionsSorted();
  const done = new Set(all
    .filter(s=>(s.exercises||[]).some(e=>(e.sets||[]).some(x=>x.done)))
    .map(s=>s.date));

  let n = 0, cur = dateStr;
  if(!done.has(cur)) cur = addDays(cur, -1);
  while(done.has(cur)){ n++; cur = addDays(cur, -1); }

  /* longest run ever, so the current one has something to beat */
  let best = 0, run = 0, prev = null;
  for(const d of [...done].sort()){
    run = (prev && addDays(prev,1)===d) ? run+1 : 1;
    if(run > best) best = run;
    prev = d;
  }

  const last7 = [];
  for(let i=6;i>=0;i--){ const d = addDays(dateStr,-i); last7.push({date:d, done:done.has(d)}); }

  return {days:n, best, todayDone:done.has(dateStr), last7, totalDays:done.size};
}

/* The four things that decide whether a day actually moved him forward.
   Shown as dots, not sentences - he asked for fewer words. */
export function lockedIn(daily, sessionDone, shots, nut){
  return [
    {k:'train', label:'Trained',  ok: !!sessionDone},
    {k:'fuel',  label:'Protein',  ok: (daily.protein||0) >= (nut?.proteinFloor||100)},
    {k:'sleep', label:'Sleep',    ok: (daily.sleepHours||0) >= 7.5},
    {k:'shot',  label:'Photos',   ok: (shots||0) > 0},
  ];
}
