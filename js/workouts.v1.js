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
  chest_back_heavy: {
    id:'chest_back_heavy', name:'Chest & Back', tag:'Heavy', mins:55,
    why:'School trained legs today, so everything above the waist is fresh. This is the heaviest pressing of your week.',
    blocks:[
      {ex:'pullup',        sets:4, rest:150, rir:1,
       note:'Start here while you are strongest. Dead hang at the bottom every rep — no bouncing. If you clear 10, start adding weight in a backpack.'},
      {ex:'bb_bench',      sets:4, rest:180, rir:1,
       note:'Three minutes between sets. It feels like a long time and it is the reason set four still looks like set one.'},
      {ex:'db_incline',    sets:3, rest:120, rir:1,
       note:'Upper chest is the part that makes a shirt fit different. Set the bench around 30° — steeper than that and it turns into a shoulder press.'},
      {ex:'bb_row',        sets:4, rest:120, rir:1,
       note:'Chest stays pointed at the floor. Pull to the bottom of your ribs, not your neck.'},
      {ex:'pec_deck',      sets:3, rest:75,  rir:0,
       note:'Last set to actual failure. This is a fly — the elbows stay wide, you are not pressing.'},
      {ex:'preacher_curl', sets:3, rest:75,  rir:0,
       note:'The pad kills the swing, which is the whole point. Lower for three full seconds.'},
      {ex:'hang_leg_raise',sets:3, rest:60,  rir:1,
       note:'Legs straight if you can hold them. Curl your hips up at the top — that is the part that hits lower abs.'},
    ],
  },

  /* ---------------- TUESDAY ---------------- */
  arms_pump: {
    id:'arms_pump', name:'Arms', tag:'Pump', mins:30,
    why:'The coach already pressed you this morning. Short arm work adds volume without adding fatigue you have to recover from.',
    blocks:[
      {ex:'db_curl',        sets:3, rest:60, rir:0, superset:'bench_dip',
       note:'Superset with the dips — curl, no rest, dip, then rest 60 s. Half the time, same work.'},
      {ex:'bench_dip',      sets:3, rest:60, rir:0,
       note:'Feet out on the floor, hands on the bench behind you. Down until your upper arms are parallel.'},
      {ex:'oh_ext',         sets:3, rest:60, rir:0,
       note:'Overhead is the one triceps angle that stretches the long head. Elbows stay pointed forward.'},
      {ex:'lat_raise_plate',sets:3, rest:60, rir:0,
       note:'A 10 lb plate in each hand, not your 25s. Lead with the elbow, stop at shoulder height.'},
      {ex:'weighted_crunch',sets:3, rest:45, rir:1,
       note:'Hold a plate on your chest. Slow on the way down.'},
    ],
  },

  /* ---------------- FRIDAY ---------------- */
  delts_traps_abs: {
    id:'delts_traps_abs', name:'Delts, Traps & Abs', tag:'Pump', mins:32,
    why:'Arms already got Monday, Wednesday and tomorrow. Friday goes to the three things that are still short: side delts, traps and abs.',
    blocks:[
      {ex:'lat_raise_plate',sets:4, rest:60, rir:0,
       note:'Fourth side-delt session of the week. Nothing grows shoulders like hitting them often and light.'},
      {ex:'db_shrug',       sets:4, rest:60, rir:0,
       note:'Your 35s, or a 25 in each hand. Straight up, hold a second at the top. Traps are what make you look built in a t-shirt.'},
      {ex:'rear_fly',       sets:3, rest:60, rir:0,
       note:'Rear delts are the half of the shoulder nobody trains. Bend to 45°, no momentum.'},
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
      {ex:'shrug',          sets:4, rest:90,  rir:1,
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
    why:'You asked for a stronger butt and legs, but school trains legs hard twice a week — so this is glute work that will not leave you flat for Monday.',
    blocks:[
      {ex:'hip_thrust',    sets:4, rest:90, rir:1,
       note:'Shoulders on the bench, bar across the hips with a towel. The best glute lift you own, and it does not beat up your legs for Monday.'},
      {ex:'glute_bridge',  sets:3, rest:60, rir:0,
       note:'Floor version, high reps. Pause two seconds at the top of every rep.'},
      {ex:'back_ext',      sets:3, rest:60, rir:1,
       note:'Over the bench. Lower back and hamstrings — the part of you that keeps the heavy stuff safe.'},
      {ex:'calf_raise',    sets:4, rest:45, rir:0,
       note:'Full stretch at the bottom, full squeeze at the top. Calves need the range more than the weight.'},
      {ex:'hang_leg_raise',sets:3, rest:60, rir:1,
       note:'Abs again. They recover fast enough to train most days.'},
      {ex:'side_plank',    sets:2, rest:45, rir:1,
       note:'Both sides. Then go ride if it is not freezing.'},
    ],
  },
};

/* day of week (0 = Sunday) -> the session that belongs there */
export const WEEK = [
  {d:0, school:null,                                     home:'glutes_core'},
  {d:1, school:{name:'PT — Lower', focus:'lower'},       home:'chest_back_heavy'},
  {d:2, school:{name:'PT — Upper', focus:'upper'},       home:'arms_pump'},
  {d:3, school:null,                                     home:'shoulders_arms_long'},
  {d:4, school:{name:'PT — Lower + agility', focus:'lower', long:true}, home:'abs_only'},
  {d:5, school:{name:'PT — Upper', focus:'upper'},       home:'delts_traps_abs'},
  {d:6, school:null,                                     home:'chest_back_volume'},
];

/* When he is beaten up, we cut from the back of the session, never the front.
   The first lifts are the ones that drive progress; the last ones are the ones
   that mostly add fatigue. */
export function trimForReadiness(blocks, score){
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
  return {blocks:[], cut:blocks.length,
          msg:'Red day. Do not train. Eat, get off your phone and sleep — you grow tonight, not in a session you have nothing for.'};
}

export function sessionFor(dateStr){
  const d = new Date(dateStr + 'T12:00:00').getDay();
  const row = WEEK.find(w=>w.d===d) || WEEK[0];
  return {...row, session: SESSIONS[row.home]};
}

/* Total planned working sets for a muscle across the written week - used to
   show him what the program is actually aiming at, not just what he has done. */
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
