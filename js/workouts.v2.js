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

  /* ---------------- MONDAY ---------------- */
  incline_back: {
    id:'incline_back', name:'Incline & Back', tag:'Heavy', mins:55,
    why:'School benches flat twice a week and does pull-ups. So home takes the angles it never touches: incline, flyes and horizontal rowing.',
    blocks:[
      {ex:'db_incline',    sets:4, rest:150, rir:1,
       note:'Incline is the angle PT skips, and upper chest is what changes how a shirt sits. Bench at about 30° — steeper and it becomes a shoulder press.'},
      {ex:'bb_row',        sets:4, rest:120, rir:1,
       note:'Horizontal pulling. Pull-ups at school build you up and down; this builds you across. Chest stays pointed at the floor.'},
      {ex:'pec_deck',      sets:3, rest:75,  rir:0,
       note:'A fly, not a press — elbows stay wide. Last set to actual failure.'},
      {ex:'pullup',        sets:2, rest:120, rir:1,
       note:'Only two sets, because the coach already gave you pull-ups this week. Dead hang at the bottom, no bouncing.'},
      {ex:'preacher_curl', sets:3, rest:75,  rir:0,
       note:'The pad kills the swing, which is the whole point. Three full seconds on the way down.'},
      {ex:'hang_leg_raise',sets:3, rest:60,  rir:1,
       note:'Legs straight if you can hold them. Curl the hips at the top — that is the lower-ab part.'},
    ],
  },

  /* ---------------- TUESDAY ---------------- */
  arms_legs: {
    id:'arms_legs', name:'Arms & Legs', tag:'Pump', mins:38,
    why:'PT does cleans and front squats in sets of three — great for strength, almost no size. Arms it never touches at all. So Tuesday is the two things school leaves on the table.',
    blocks:[
      {ex:'db_curl',   sets:3, rest:60, rir:0, superset:'bench_dip',
       note:'Superset with the dips — curl, straight into dips, then rest 60 s. Half the time, same work.'},
      {ex:'bench_dip', sets:3, rest:60, rir:0,
       note:'Feet out, hands on the bench behind you. Down until your upper arms are parallel.'},
      {ex:'oh_ext',    sets:3, rest:60, rir:0,
       note:'Overhead is the one triceps angle that stretches the long head.'},
      {ex:'goblet',    sets:3, rest:90, rir:1,
       note:'Sets of 12–15 with your 35. Triples at school build the nervous system; this is the rep range that actually builds the leg.'},
      {ex:'lunge',     sets:3, rest:75, rir:1,
       note:'Long steps, back knee low. This and the hip thrusts on Sunday are where the glutes come from.'},
      {ex:'lat_raise_plate', sets:3, rest:60, rir:0,
       note:'A 10 lb plate per hand, not your 25s. Lead with the elbow, stop at shoulder height.'},
      {ex:'weighted_crunch', sets:3, rest:45, rir:1,
       note:'Plate on the chest, slow down.'},
    ],
  },

  /* ---------------- FRIDAY ---------------- */
  delts_traps_abs: {
    id:'delts_traps_abs', name:'Delts, Traps & Abs', tag:'Pump', mins:32,
    why:'Arms already got Monday, Wednesday and tomorrow. Friday goes to the three things that are still short: side delts, traps and abs.',
    blocks:[
      {ex:'lat_raise_plate',sets:4, rest:60, rir:0,
       note:'Fourth side-delt session of the week. Nothing grows shoulders like hitting them often and light.'},
      {ex:'db_shrug',       sets:2, rest:60, rir:0,
       note:'Only two sets — clean pulls at school already hammer your traps twice a week. Your 35s, or a 25 in each hand. Straight up, hold a second at the top. Traps are what make you look built in a t-shirt.'},
      {ex:'rear_fly',       sets:4, rest:60, rir:0,
       note:'Rear delts are the half of the shoulder nobody trains — not at school, not anywhere. Bend to 45°, no momentum.'},
      {ex:'hang_knee_raise',sets:3, rest:60, rir:1,
       note:'Hips curl up at the top — that is the part that hits lower abs.'},
      {ex:'russian_twist',  sets:3, rest:45, rir:1,
       note:'Obliques. Rotate from the ribs, not the arms.'},
    ],
  },

  /* ---------------- WEDNESDAY ---------------- */
  shoulders_arms_long: {
    id:'shoulders_arms_long', name:'Shoulders & Arms', tag:'The long one', mins:85,
    why:'Your biggest window of the week, and tomorrow is a leg day at school — so you can bury your upper body tonight and it costs you nothing.',
    blocks:[
      {ex:'ohp',            sets:4, rest:180, rir:1,
       note:'Standing, from the front rack. Squeeze your glutes so you press instead of leaning back.'},
      {ex:'db_ohp',         sets:3, rest:120, rir:1,
       note:'Seated on the incline bench set upright. Dumbbells let the shoulder move the way it wants to.'},
      {ex:'lat_raise_plate',sets:4, rest:60,  rir:0,
       note:'Four sets, high reps, short rest. Side delts are what make shoulders look wide from the front.'},
      {ex:'rear_fly',       sets:3, rest:60,  rir:0,
       note:'Light. If your traps are doing it, it is too heavy.'},
      {ex:'shrug',          sets:3, rest:90,  rir:1,
       note:'Straight up, not in circles. Hold the top for a full second.'},
      {ex:'preacher_curl',  sets:4, rest:75,  rir:0,
       note:'Your favourite, so it gets four sets on your biggest day. Last set, take it to failure then do three slow negatives.'},
      {ex:'hammer_curl',    sets:2, rest:60,  rir:0,
       note:'Neutral grip. This builds the muscle under the biceps that pushes the peak up.'},
      {ex:'cgbp',           sets:3, rest:90,  rir:1,
       note:'Hands about shoulder width. Elbows tucked. This is the heaviest triceps work you own.'},
      {ex:'skull',          sets:3, rest:75,  rir:0,
       note:'Lower to your forehead, not your chin. If your elbows flare you are bench pressing.'},
      {ex:'bench_dip',      sets:2, rest:60,  rir:0,
       note:'Finisher. Both sets to failure — nothing left in the arms when you walk away.'},
      {ex:'hang_knee_raise',sets:3, rest:60,  rir:1,
       note:'Knees to chest, hips curling up. Control the way down.'},
      {ex:'plank',          sets:2, rest:45,  rir:1,
       note:'Squeeze everything. 45 seconds of hard beats 2 minutes of sagging.'},
    ],
  },

  /* ---------------- THURSDAY ---------------- */
  abs_only: {
    id:'abs_only', name:'Abs only', tag:'Stay off the legs', mins:20,
    why:'You just did 100 minutes of lower body and agility. Adding anything heavy on top of that buys you nothing and costs you Friday.',
    blocks:[
      {ex:'hang_leg_raise', sets:3, rest:60, rir:1, note:'Lower abs first, while you still have grip.'},
      {ex:'weighted_crunch',sets:3, rest:45, rir:0, note:'Plate on the chest. Abs respond to load like anything else.'},
      {ex:'russian_twist',  sets:3, rest:45, rir:1, note:'Obliques. Rotate from the ribs, not the arms.'},
      {ex:'plank',          sets:3, rest:45, rir:1, note:'Finish here and go eat.'},
    ],
  },

  /* ---------------- SATURDAY ---------------- */
  chest_back_volume: {
    id:'chest_back_volume', name:'Chest, Back & Arms', tag:'Volume', mins:80,
    why:'No school tomorrow and no school Monday morning until lower body — so this is the session you are allowed to be wrecked by.',
    blocks:[
      {ex:'bb_incline',     sets:4, rest:180, rir:1,
       note:'Incline leads today because upper chest is the weak point on almost everyone, and it deserves the fresh slot once a week.'},
      {ex:'chinup',         sets:4, rest:150, rir:1,
       note:'Underhand. Same pull as a pull-up but your biceps get a far bigger share.'},
      {ex:'db_bench',       sets:3, rest:120, rir:1,
       note:'Dumbbells after the barbell — deeper stretch at the bottom than a bar lets you get.'},
      {ex:'db_row',         sets:3, rest:90,  rir:1,
       note:'One arm, knee on the bench. Pull to your hip, not your shoulder.'},
      {ex:'pec_deck',       sets:3, rest:75,  rir:0,
       note:'Second fly session of the week. Last set to failure.'},
      {ex:'lat_raise_plate',sets:3, rest:60,  rir:0,
       note:'Side delts get a third exposure this week. That frequency is what grows them.'},
      {ex:'bb_curl',        sets:3, rest:75,  rir:0,
       note:'Standing, strict. Back against a wall if you catch yourself swinging.'},
      {ex:'oh_ext',         sets:3, rest:60,  rir:0,
       note:'Triceps under stretch, to finish what the pressing started.'},
      {ex:'ab_wheel',       sets:3, rest:60,  rir:1,
       note:'If you have no wheel, swap it for a long plank. Do not let your lower back sag.'},
    ],
  },

  /* ---------------- SUNDAY ---------------- */
  glutes_core: {
    id:'glutes_core', name:'Glutes & Core', tag:'Light', mins:45,
    why:'PT already gives you RDLs, single-leg RDLs and GHD extensions twice a week, so your hamstrings and lower back are covered. This is the glute and calf work it misses, light enough that Monday is unaffected.',
    blocks:[
      {ex:'hip_thrust',    sets:3, rest:90, rir:1,
       note:'Shoulders on the bench, bar across the hips with a towel. The best glute lift you own, and it does not beat up your legs for Monday.'},
      {ex:'glute_bridge',  sets:3, rest:60, rir:0,
       note:'Floor version, high reps. Pause two seconds at the top of every rep.'},
      {ex:'calf_raise',    sets:4, rest:45, rir:0,
       note:'Full stretch at the bottom, full squeeze at the top. Calves need the range more than the weight.'},
      {ex:'hang_leg_raise',sets:3, rest:60, rir:1,
       note:'Abs again. They recover fast enough to train most days.'},
      {ex:'side_plank',    sets:2, rest:45, rir:1,
       note:'Both sides. Then go ride if it is not freezing.'},
    ],
  },
};

/* What PT actually looks like, in his words, so logging it is one tap and the
   home plan can read real numbers instead of assuming. Cleans, front squats and
   pulls at 3x3 are nervous-system work: heavy, fast, and almost no hypertrophy
   volume - which is exactly why they do not make him sore and why his legs are
   not growing from them. The home program is built to cover what this misses. */
export const SCHOOL_PT = {
  lower: {
    name:'PT — Lower', mins:45,
    blocks:[
      {ex:'clean',       sets:3, reps:3, note:'1×5 to warm up, then 3×3 working'},
      {ex:'front_squat', sets:3, reps:3, note:'1×5 to warm up, then 3×3 working'},
      {ex:'clean_pull',  sets:3, reps:3, note:'1×5 to warm up, then 3×3 working'},
      {ex:'rdl',         sets:3, reps:5},
      {ex:'sl_oh_rdl',   sets:3, reps:8},
      {ex:'ghd_ext',     sets:3, reps:10},
    ],
  },
  lower_agility: {
    name:'PT — Lower + agility', mins:100,
    blocks:[
      {ex:'clean',       sets:3, reps:3},
      {ex:'front_squat', sets:3, reps:3},
      {ex:'clean_pull',  sets:3, reps:3},
      {ex:'rdl',         sets:3, reps:5},
      {ex:'agility',     sets:1, reps:1, note:'skips, bounds, shuffles, switches, sprints, skips for height then distance, box jumps'},
    ],
  },
  upper: {
    name:'PT — Upper', mins:45,
    blocks:[
      {ex:'bb_bench', sets:4, reps:5},
      {ex:'pullup',   sets:4, reps:8},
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
export const LIBRARY = ['shoulders_arms_long','chest_back_volume','incline_back',
                        'arms_legs','delts_traps_abs','glutes_core','abs_only'];

/* day of week (0 = Sunday) -> a fallback only, used before anything is logged */
export const WEEK = [
  {d:0, school:null,                                     home:'glutes_core'},
  {d:1, school:{name:'PT — Lower', focus:'lower'},       home:'incline_back'},
  {d:2, school:{name:'PT — Upper', focus:'upper'},       home:'arms_legs'},
  {d:3, school:null,                                     home:'shoulders_arms_long'},
  {d:4, school:{name:'PT — Lower + agility', focus:'lower', long:true}, home:'abs_only'},
  {d:5, school:{name:'PT — Upper', focus:'upper'},       home:'delts_traps_abs'},
  {d:6, school:null,                                     home:'chest_back_volume'},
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
