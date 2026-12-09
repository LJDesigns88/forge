/* ===== workouts.js — the actual programs =====

   These are written sessions, not generated ones. Levi asked for real plans,
   so the exercise, the order, the set count, the rest and the rep range are all
   decided in advance and the app only fills in the weight.

   The week is built around his school Performance Training schedule:
     Mon  school LOWER (45 min)        Tue  school UPPER (45 min)
     Wed  no class                     Thu  school LOWER + agility (100 min)
     Fri  school UPPER (45 min)        Sat/Sun free

   He wants to be hammered on upper body so the next school lower day is
   unaffected. That points the two biggest home sessions at Wednesday and
   Saturday - Wednesday's soreness lands on Thursday's leg day, Saturday's
   lands on Monday's. The school upper days (Tue, Fri) get short pump work
   only, because the coach already pressed him that morning.

   Order inside a session follows the evidence: the lift that needs the most
   force output goes first while he is fresh; isolation goes last, where
   fatigue costs the least. Compounds get 2.5-3 min of rest because shorter
   rest measurably cuts the next set's reps. Isolation gets 60-90 s.

   Volume targets the top of the 10-20 sets-per-muscle-per-week range for the
   muscles he ranked first: chest, side delts, biceps, triceps - roughly
   chest 22, side delts 17, biceps 18, triceps 17 direct sets a week, spread
   over at least two sessions each, which beats dumping it all in one day.

   RIR = reps in reserve. RIR 1 means stop with one good rep left.            */

export const SESSIONS = {

  /* ---------------- MONDAY — after school lower PT ---------------- */
  chest_back: {
    id:'chest_back', name:'Chest & Back', tag:'Heavy', mins:50,
    why:'School benches flat and does pull-ups. Home takes the angles it never touches: incline, flyes and horizontal rowing.',
    blocks:[
      {ex:'db_incline',    sets:4, rest:150, rir:1,
       note:'Incline is the angle PT skips, and the upper chest is what changes how a shirt sits. Bench around 30°.'},
      {ex:'bb_row',        sets:4, rest:150, rir:1,
       note:'Horizontal pulling. Pull-ups build you up and down; this builds you across. Chest stays pointed at the floor.'},
      {ex:'pec_deck',      sets:2, rest:90,  rir:0,
       note:'A fly, not a press — elbows stay wide. Both sets to actual failure.'},
      {ex:'preacher_curl', sets:3, rest:90,  rir:0,
       note:'The pad kills the swing, which is the point. Three seconds down.'},
      {ex:'rear_fly',      sets:2, rest:60,  rir:0,
       note:'Light. If your traps are doing it, it is too heavy.'},
    ],
  },

  /* ---------------- TUESDAY & THURSDAY ---------------- */
  rest_day: {
    id:'rest_day', name:'Rest', tag:'On purpose', mins:0, rest:true,
    why:'This is a real part of the program, not a gap in it. You train 11 times a week between PT and home — the evidence says the productive ceiling is well under that, and the overage costs you sleep and the quality of the sets that matter. You grow today.',
    blocks:[],
  },

  /* ---------------- WEDNESDAY — no school PT ---------------- */
  delts_arms: {
    id:'delts_arms', name:'Delts & Arms', tag:'Priority', mins:55,
    why:'Side and rear delts are what make shoulders look wide, and nothing in your week trains them — not PT, not your pressing. This is the session that moves your top goal.',
    blocks:[
      {ex:'ohp',            sets:3, rest:180, rir:1,
       note:'Three sets, not four. Your front delts already get hammered by every press you do — this is here for the overhead strength, not for more front delt volume.'},
      {ex:'lat_raise_plate',sets:5, rest:60,  rir:0,
       note:'A 10 lb plate per hand, not your 25s. Five sets because this is the single most under-trained muscle you own.'},
      {ex:'rear_fly',       sets:3, rest:60,  rir:0,
       note:'Bend to 45°, no momentum. Rear delts finish the shoulder off from the side.'},
      {ex:'preacher_curl',  sets:3, rest:90,  rir:0,
       note:'Last set to failure, then three slow negatives.'},
      {ex:'skull',          sets:3, rest:90,  rir:0,
       note:'Lower to your forehead, not your chin. Elbows flaring means you are bench pressing.'},
      {ex:'prone_y_raise',  sets:2, rest:60,  rir:1,
       note:'Face down on the incline, thumbs up, 5–10 lb. Lower traps — it changes how you stand.'},
      {ex:'hang_knee_raise',sets:3, rest:60,  rir:1,
       note:'Hips curl up at the top. Abs recover fast — they can take work most days.'},
    ],
  },

  /* ---------------- FRIDAY — after school upper PT ---------------- */
  delts_arms_core: {
    id:'delts_arms_core', name:'Side Delts, Arms & Core', tag:'Pump', mins:45,
    why:'The coach already pressed you this morning. Short, and aimed at the three things PT leaves alone: side delts, arms and abs.',
    blocks:[
      {ex:'lat_raise_plate',sets:5, rest:60, rir:0,
       note:'Second side-delt session of the week. Frequency is what grows them.'},
      {ex:'db_curl',        sets:2, rest:60, rir:0, superset:'oh_ext',
       note:'Superset with the overhead extension — curl, straight into triceps, then rest 60 s.'},
      {ex:'oh_ext',         sets:2, rest:60, rir:0,
       note:'Overhead is the one triceps angle that stretches the long head.'},
      {ex:'weighted_crunch',sets:2, rest:45, rir:0,
       note:'Plate on the chest. Abs respond to load like anything else — a 50-rep unweighted set is not a stimulus.'},
      {ex:'hang_leg_raise', sets:3, rest:60, rir:1,
       note:'Legs straight if you can hold them. Curl the hips at the top.'},
      {ex:'ext_rotation',   sets:2, rest:45, rir:1,
       note:'5 lb, elbow pinned to your side. This is the muscle that keeps your shoulder healthy under all that benching.'},
    ],
  },

  /* ---------------- SATURDAY ---------------- */
  chest_back_arms: {
    id:'chest_back_arms', name:'Chest, Back & Arms', tag:'Volume', mins:60,
    why:'Your longest session, and still only 20 sets. Nothing after about 11 sets for one muscle in a sitting pays for itself — the old 37-set day was mostly paid for in recovery.',
    blocks:[
      {ex:'bb_incline',     sets:4, rest:180, rir:1,
       note:'Heaviest pressing of your week, while you are fresh. PT benches flat; you build the top half.'},
      {ex:'chinup',         sets:3, rest:150, rir:1,
       note:'Underhand — same pull, far bigger biceps share.'},
      {ex:'db_row',         sets:3, rest:90,  rir:1,
       note:'One arm, knee on the bench. Pull to your hip.'},
      {ex:'pec_deck',       sets:2, rest:90,  rir:0,
       note:'Second fly session this week. Both sets to failure.'},
      {ex:'lat_raise_plate',sets:3, rest:60,  rir:0,
       note:'Third side-delt exposure. This is the muscle your goals actually hinge on.'},
      {ex:'cgbp',           sets:2, rest:90,  rir:1,
       note:'Hands shoulder width, elbows tucked. The heaviest triceps work you own.'},
    ],
  },

  /* ---------------- SUNDAY ---------------- */
  posterior_core: {
    id:'posterior_core', name:'Glutes, Core & Shoulder Health', tag:'Light', mins:40,
    why:'PT already gives you cleans, front squats, clean pulls, RDLs, single-leg RDLs and GHD extensions twice a week. Doubling that at home was spending your recovery on your lowest-priority muscles. This is the short slot that is left, plus the injury-proofing nothing else covers.',
    blocks:[
      {ex:'hip_thrust',      sets:3, rest:90, rir:1,
       note:'Shoulders on the bench, bar across the hips with a towel. Your one glute slot — make it count.'},
      {ex:'copenhagen_hold', sets:2, rest:60, rir:1,
       note:'Knee on the bench to start. Nothing in your entire week trained adductors before this, and groin pulls are the most common non-contact injury in field sport.'},
      {ex:'calf_raise',      sets:4, rest:45, rir:0,
       note:'Full stretch at the bottom, pause a second. Calves need range more than weight.'},
      {ex:'bb_rollout',      sets:3, rest:75, rir:1,
       note:'Ribs down, hips tucked. If your lower back arches you went too far.'},
      {ex:'hang_leg_raise',  sets:3, rest:60, rir:1,
       note:'Abs recover fast enough to train most days.'},
      {ex:'band_pull_apart', sets:2, rest:45, rir:1,
       note:'Shoulder health, two minutes, and it makes every press next week feel better.'},
    ],
  },
};

/* Movement patterns. Volume numbers alone miss the point that a flat barbell
   bench at school and a dumbbell bench at home are the same stimulus twice. */
export const PATTERN = {
  horiz_press:  ['bb_bench','db_bench','cgbp','dip','pushup','pushup_dec'],
  incline_press:['bb_incline','db_incline'],
  fly:          ['pec_deck','db_fly_inc'],
  vert_press:   ['ohp','db_ohp','arnold'],
  vert_pull:    ['pullup','pullup_wide','chinup','neutral_pullup'],
  horiz_pull:   ['bb_row','db_row','pendlay'],
  squat:        ['back_squat','front_squat','goblet','bulgarian','lunge','leg_press'],
  hinge:        ['rdl','db_rdl','deadlift','clean','clean_pull','sl_oh_rdl','back_ext','ghd_ext'],
  glute:        ['hip_thrust','glute_bridge'],
  curl:         ['bb_curl','ez_curl','preacher_curl','db_curl','hammer_curl','incline_curl','conc_curl'],
  tri:          ['skull','oh_ext','kickback','bench_dip'],
  lateral:      ['lat_raise','lat_raise_plate'],
  shrug:        ['shrug','db_shrug','upright_row'],
};
export const patternOf = exId => Object.keys(PATTERN).find(k=>PATTERN[k].includes(exId)) || null;

/* The library of home sessions, in the order they are worth reaching for when
   nothing else distinguishes them. */
export const LIBRARY = ['delts_arms','chest_back_arms','chest_back',
                        'delts_arms_core','posterior_core','rest_day'];

/* day of week (0 = Sunday) -> a fallback only, used before anything is logged */
export const WEEK = [
  {d:0, school:null,                                     home:'posterior_core'},
  {d:1, school:{name:'PT — Lower', focus:'lower'},       home:'chest_back'},
  {d:2, school:{name:'PT — Upper', focus:'upper'},       home:'rest_day'},
  {d:3, school:null,                                     home:'delts_arms'},
  {d:4, school:{name:'PT — Lower + agility', focus:'lower', long:true}, home:'rest_day'},
  {d:5, school:{name:'PT — Upper', focus:'upper'},       home:'delts_arms_core'},
  {d:6, school:null,                                     home:'chest_back_arms'},
];

/* When he is beaten up, we cut from the back of the session, never the front.
   The first lifts are the ones that drive progress; the last ones are the ones
   that mostly add fatigue. */
export function trimForReadiness(blocks, score){
  /* No check-in means no score. null fails every >= comparison below, which
     used to drop straight through to "Red day" and delete the session. An
     unknown day trains as written. */
  if(score == null) return {blocks, cut:0, msg:null};
  if(score >= 80) return {blocks, cut:0, msg:null};
  if(score >= 65){
    const keep = Math.max(3, Math.ceil(blocks.length*0.7));
    return {blocks:blocks.slice(0,keep), cut:blocks.length-keep,
            msg:'Amber day — the last few lifts are cut. The big ones still happen, and that is what actually matters.'};
  }
  if(score >= 50){
    const keep = Math.max(2, Math.ceil(blocks.length*0.45));
    return {blocks:blocks.slice(0,keep), cut:blocks.length-keep,
            msg:'Rough day. Two or three hard sets of the main lift, then stop. Showing up beats skipping; grinding a full session on this does not.'};
  }
  return {blocks:[], cut:blocks.length, red:true,
          msg:'Red day. Do not train. Eat, get off your phone and sleep — you grow tonight, not in a session you have nothing for.'};
}

/* He asked from the start to be able to bypass this when he wants to. The
   evidence still decides the default; this just means the app states the cost
   and then gets out of the way instead of leaving him with a blank screen. */
export function overrideRed(blocks){
  const keep = Math.max(2, Math.ceil(blocks.length*0.3));
  return {blocks:blocks.slice(0,keep), cut:blocks.length-keep, red:true, overridden:true,
          msg:'Training anyway. First few lifts only, nothing to failure, stop if it feels bad — and the number says tonight is for sleeping.'};
}

export function sessionFor(dateStr){
  const d = new Date(dateStr + 'T12:00:00').getDay();
  const row = WEEK.find(w=>w.d===d) || WEEK[0];
  return {...row, session: SESSIONS[row.home]};
}

/* Total planned working sets for a muscle across the written week - used to
   show him what the program is actually aiming at, not just what he has done. */
export function trainsLower(dateStr, byIdFn){
  const s = sessionFor(dateStr).session;
  if(!s) return false;
  return s.blocks.some(b=>{
    const ex = byIdFn(b.ex); if(!ex) return false;
    return ['quads','glutes','hams','calves'].some(m=>(ex.m[m]||0) >= 0.8);
  });
}

export function plannedWeekVolume(byIdFn){
  const out = {};
  for(const row of WEEK){
    const s = SESSIONS[row.home]; if(!s) continue;
    for(const b of s.blocks){
      const ex = byIdFn(b.ex); if(!ex) continue;
      for(const [m,w] of Object.entries(ex.m)) out[m] = +((out[m]||0) + b.sets*w).toFixed(1);
    }
  }
  return out;
}
