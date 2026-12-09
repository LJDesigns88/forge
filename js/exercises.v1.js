/* ===== exercises.js — exercise library, muscle taxonomy, equipment =====
   Muscle contributions are "fractional sets": doing 1 set of incline bench
   credits 1.0 set to chest and 0.5 to front delts / triceps. This is how
   weekly volume is actually counted in the hypertrophy literature. */

export const MUSCLES = {
  chest:      {name:'Chest',         group:'chest',     side:'front'},
  front_delts:{name:'Front delts',   group:'shoulders', side:'front'},
  side_delts: {name:'Side delts',    group:'shoulders', side:'front'},
  rear_delts: {name:'Rear delts',    group:'shoulders', side:'back'},
  biceps:     {name:'Biceps',        group:'arms',      side:'front'},
  triceps:    {name:'Triceps',       group:'arms',      side:'back'},
  forearms:   {name:'Forearms',      group:'arms',      side:'front'},
  lats:       {name:'Lats',          group:'back',      side:'back'},
  mid_back:   {name:'Mid back',      group:'back',      side:'back'},
  traps:      {name:'Traps',         group:'traps',     side:'back'},
  lower_back: {name:'Lower back',    group:'back',      side:'back'},
  abs:        {name:'Upper abs',     group:'abs',       side:'front'},
  lower_abs:  {name:'Lower abs',     group:'abs',       side:'front'},
  obliques:   {name:'Obliques',      group:'abs',       side:'front'},
  glutes:     {name:'Glutes',        group:'glutes',    side:'back'},
  quads:      {name:'Quads',         group:'legs',      side:'front'},
  hams:       {name:'Hamstrings',    group:'legs',      side:'back'},
  adductors:  {name:'Adductors',     group:'legs',      side:'front'},
  calves:     {name:'Calves',        group:'legs',      side:'back'},
  neck:       {name:'Neck',          group:'traps',     side:'front'},
};

/* Levi's priority ranking → drives target weekly volume.
   10-20 sets/muscle/week is the evidence-backed hypertrophy range;
   priority muscles sit at the top of it, everything else maintains. */
export const PRIORITY = {
  chest:        {rank:1, target:22},
  front_delts:  {rank:1, target:16},
  side_delts:   {rank:1, target:18},
  biceps:       {rank:1, target:20},
  triceps:      {rank:1, target:22},
  lats:         {rank:2, target:16},
  mid_back:     {rank:2, target:14},
  traps:        {rank:2, target:10},
  abs:          {rank:2, target:24},
  lower_abs:    {rank:2, target:18},
  glutes:       {rank:2, target:14, school:true},
  quads:        {rank:3, target:14, school:true},
  hams:         {rank:3, target:12, school:true},
  rear_delts:   {rank:3, target:10},
  obliques:     {rank:3, target:8},
  calves:       {rank:3, target:8, school:true},
  lower_back:   {rank:3, target:8, school:true},
  adductors:    {rank:3, target:6, school:true},
  forearms:     {rank:3, target:6},
  neck:         {rank:3, target:4, school:true},
};

/* equipment tokens */
export const EQUIP = {
  bw:'Bodyweight', bench:'Flat bench', incline:'Incline bench', pecdeck:'Butterfly / pec deck',
  preacher:'Preacher curl pad', bar:'Straight bar', ezbar:'Curl bar', db:'Dumbbells',
  pullup:'Pull-up bar', rack:'Squat rack', platform:'Lifting platform', cable:'Cable stack',
  machine:'Machines', box:'Plyo box', field:'Field / turf', bike:'Mountain bike', band:'Band',
};

/* home inventory — edit in Settings */
export const HOME_DEFAULT = {
  have:['bw','bench','incline','pecdeck','preacher','bar','ezbar','db','pullup'],
  barWeight:5,             // his straight bar is a light standard bar, not an Olympic 45
  ezbarWeight:45,          // the curl bar is the heavy one - 45 lb before a single plate
  dbs:[25,25,35],
  plates:{25:2,15:2,10:2,6:2,2.5:2},   // ask: how many of each?
};

const E = (id,name,o)=>({id,name,
  m:o.m, equip:o.equip||[], where:o.where||'both', cat:o.cat||'accessory',
  reps:o.reps||[8,12], rest:o.rest||120, unilateral:!!o.uni, note:o.note||'',
  load:o.load||'weight', // weight | bw | bwplus | time | dist | none
});

export const EXERCISES = [
  /* ---------- chest ---------- */
  E('bb_bench','Barbell bench press',{m:{chest:1,front_delts:.5,triceps:.5},equip:['bench','bar'],cat:'main',reps:[5,8],rest:180}),
  E('bb_incline','Incline barbell press',{m:{chest:1,front_delts:.6,triceps:.5},equip:['incline','bar'],cat:'main',reps:[6,10],rest:180}),
  E('db_bench','Dumbbell bench press',{m:{chest:1,front_delts:.5,triceps:.5},equip:['bench','db'],cat:'main',reps:[8,12],rest:150}),
  E('db_incline','Incline dumbbell press',{m:{chest:1,front_delts:.6,triceps:.4},equip:['incline','db'],cat:'main',reps:[8,12],rest:150}),
  E('pec_deck','Pec deck / butterfly',{m:{chest:1,front_delts:.2},equip:['pecdeck'],reps:[10,15],rest:90}),
  E('db_fly_inc','Incline dumbbell fly',{m:{chest:1},equip:['incline','db'],reps:[10,15],rest:90}),
  E('pushup','Push-up',{m:{chest:1,front_delts:.4,triceps:.5,abs:.3},equip:['bw'],reps:[12,25],rest:75,load:'bw'}),
  E('pushup_dec','Feet-elevated push-up',{m:{chest:1,front_delts:.5,triceps:.5,abs:.3},equip:['bw','bench'],reps:[10,20],rest:90,load:'bw'}),
  E('dip','Dip',{m:{chest:.8,triceps:1,front_delts:.4},equip:['bw'],where:'school',reps:[6,12],rest:120,load:'bwplus'}),

  /* ---------- shoulders ---------- */
  E('ohp','Standing overhead press',{m:{front_delts:1,side_delts:.4,triceps:.5,abs:.3},equip:['bar'],cat:'main',reps:[5,8],rest:180}),
  E('db_ohp','Seated dumbbell press',{m:{front_delts:1,side_delts:.5,triceps:.5},equip:['bench','db'],cat:'main',reps:[8,12],rest:150}),
  E('lat_raise','Dumbbell lateral raise',{m:{side_delts:1},equip:['db'],reps:[12,20],rest:75,note:'Lead with the elbow, no swinging'}),
  E('lat_raise_plate','Plate lateral raise',{m:{side_delts:1},equip:['bw'],reps:[12,20],rest:75,note:'Use a 10 or 6 lb plate when DBs are too heavy'}),
  E('front_raise','Front raise',{m:{front_delts:1},equip:['db'],reps:[10,15],rest:75}),
  E('rear_fly','Bent-over rear delt fly',{m:{rear_delts:1,mid_back:.4},equip:['db'],reps:[12,20],rest:75}),
  E('upright_row','Upright row',{m:{side_delts:.8,traps:1},equip:['bar'],reps:[10,15],rest:90}),
  E('arnold','Arnold press',{m:{front_delts:1,side_delts:.5,triceps:.4},equip:['bench','db'],reps:[10,14],rest:120}),

  /* ---------- back ---------- */
  E('pullup','Pull-up',{m:{lats:1,mid_back:.5,biceps:.5,forearms:.3},equip:['pullup'],cat:'main',reps:[4,12],rest:150,load:'bwplus'}),
  E('pullup_wide','Wide-grip pull-up',{m:{lats:1,mid_back:.5,biceps:.4},equip:['pullup'],cat:'main',reps:[4,10],rest:150,load:'bwplus'}),
  E('chinup','Chin-up',{m:{lats:1,biceps:.8,mid_back:.4},equip:['pullup'],cat:'main',reps:[5,12],rest:150,load:'bwplus'}),
  E('neutral_pullup','Neutral-grip pull-up',{m:{lats:1,biceps:.6,mid_back:.5},equip:['pullup'],reps:[5,12],rest:150,load:'bwplus'}),
  E('bb_row','Barbell row',{m:{lats:.8,mid_back:1,rear_delts:.4,biceps:.4,lower_back:.4},equip:['bar'],cat:'main',reps:[6,10],rest:150}),
  E('db_row','One-arm dumbbell row',{m:{lats:1,mid_back:.7,biceps:.4},equip:['db','bench'],reps:[8,14],rest:105,uni:true}),
  E('pendlay','Pendlay row',{m:{mid_back:1,lats:.7,lower_back:.4},equip:['bar'],reps:[5,8],rest:150}),
  E('shrug','Barbell shrug',{m:{traps:1},equip:['bar'],reps:[10,15],rest:90}),
  E('db_shrug','Dumbbell shrug',{m:{traps:1},equip:['db'],reps:[12,20],rest:75}),
  E('face_pull','Cable face pull',{m:{rear_delts:1,traps:.5,mid_back:.5},equip:['cable'],where:'school',reps:[12,20],rest:75}),
  E('lat_pulldown','Lat pulldown',{m:{lats:1,biceps:.4,mid_back:.4},equip:['cable'],where:'school',reps:[8,14],rest:120}),
  E('seated_row','Seated cable row',{m:{mid_back:1,lats:.7,biceps:.4},equip:['cable'],where:'school',reps:[8,14],rest:120}),
  E('back_ext','Back extension',{m:{lower_back:1,glutes:.5,hams:.4},equip:['bw'],reps:[12,20],rest:75,load:'bw'}),

  /* ---------- arms ---------- */
  E('bb_curl','Barbell curl',{m:{biceps:1,forearms:.3},equip:['bar'],reps:[8,12],rest:90}),
  E('ez_curl','EZ-bar curl',{m:{biceps:1,forearms:.3},equip:['ezbar'],reps:[8,12],rest:90}),
  E('preacher_curl','Preacher curl',{m:{biceps:1},equip:['preacher','ezbar'],reps:[10,14],rest:90,note:'Strictest biceps builder you own'}),
  E('db_curl','Dumbbell curl',{m:{biceps:1,forearms:.3},equip:['db'],reps:[10,14],rest:75}),
  E('hammer_curl','Hammer curl',{m:{biceps:1,forearms:.6},equip:['db'],reps:[10,15],rest:75}),
  E('incline_curl','Incline dumbbell curl',{m:{biceps:1},equip:['incline','db'],reps:[10,14],rest:90,note:'Stretched position — great for growth'}),
  E('conc_curl','Concentration curl',{m:{biceps:1},equip:['db'],reps:[10,15],rest:60,uni:true}),
  E('skull','Skullcrusher',{m:{triceps:1},equip:['ezbar','bench'],reps:[10,14],rest:90}),
  E('cgbp','Close-grip bench press',{m:{triceps:1,chest:.6,front_delts:.3},equip:['bench','bar'],reps:[8,12],rest:150}),
  E('oh_ext','Overhead dumbbell extension',{m:{triceps:1},equip:['db'],reps:[10,15],rest:90,note:'Long-head stretch — the part that fills the arm out'}),
  E('kickback','Dumbbell kickback',{m:{triceps:1},equip:['db'],reps:[12,18],rest:60}),
  E('bench_dip','Bench dip',{m:{triceps:1,chest:.4,front_delts:.3},equip:['bench'],reps:[12,20],rest:75,load:'bw'}),
  E('wrist_curl','Wrist curl',{m:{forearms:1},equip:['db'],reps:[15,25],rest:60}),

  /* ---------- legs ---------- */
  E('back_squat','Back squat',{m:{quads:1,glutes:.7,adductors:.4,lower_back:.4,hams:.3},equip:['rack','bar'],where:'school',cat:'main',reps:[4,8],rest:210}),
  E('front_squat','Front squat',{m:{quads:1,glutes:.5,abs:.4,traps:.3},equip:['rack','bar'],where:'school',cat:'main',reps:[4,8],rest:210}),
  E('deadlift','Deadlift',{m:{hams:1,glutes:1,lower_back:1,traps:.5,lats:.4},equip:['platform','bar'],where:'school',cat:'main',reps:[3,6],rest:240}),
  E('rdl','Romanian deadlift',{m:{hams:1,glutes:.8,lower_back:.6},equip:['bar'],cat:'main',reps:[6,10],rest:180,note:'Hinge, flat back, feel the hamstring stretch'}),
  E('db_rdl','Dumbbell RDL',{m:{hams:1,glutes:.8,lower_back:.5},equip:['db'],reps:[8,14],rest:120}),
  E('bulgarian','Bulgarian split squat',{m:{quads:1,glutes:.9,adductors:.4},equip:['db','bench'],reps:[8,12],rest:120,uni:true,note:'Brutal and it builds the butt'}),
  E('lunge','Walking lunge',{m:{quads:.8,glutes:1,hams:.4},equip:['db'],reps:[10,16],rest:120,uni:true}),
  E('step_up','Step-up',{m:{glutes:1,quads:.8},equip:['db','box'],reps:[8,14],rest:105,uni:true}),
  E('hip_thrust','Barbell hip thrust',{m:{glutes:1,hams:.5},equip:['bar','bench'],reps:[8,15],rest:150,note:'Best direct glute builder there is'}),
  E('goblet','Goblet squat',{m:{quads:1,glutes:.6,abs:.3},equip:['db'],reps:[10,15],rest:105}),
  E('leg_press','Leg press',{m:{quads:1,glutes:.6},equip:['machine'],where:'school',reps:[10,15],rest:150}),
  E('leg_curl','Leg curl',{m:{hams:1},equip:['machine'],where:'school',reps:[10,15],rest:90}),
  E('leg_ext','Leg extension',{m:{quads:1},equip:['machine'],where:'school',reps:[12,18],rest:90}),
  E('calf_raise','Standing calf raise',{m:{calves:1},equip:['db'],reps:[12,20],rest:75}),
  E('nordic','Nordic hamstring curl',{m:{hams:1},equip:['bw'],reps:[5,10],rest:120,load:'bw',note:'Best hamstring injury-proofer for sprinting'}),
  E('glute_bridge','Glute bridge',{m:{glutes:1,hams:.4},equip:['bw'],reps:[15,25],rest:60,load:'bw'}),

  /* ---------- abs ---------- */
  E('hang_leg_raise','Hanging leg raise',{m:{lower_abs:1,abs:.6,forearms:.3},equip:['pullup'],reps:[8,15],rest:90,load:'bw',note:'The single best lower-ab move you own'}),
  E('hang_knee_raise','Hanging knee raise',{m:{lower_abs:1,abs:.5},equip:['pullup'],reps:[10,20],rest:75,load:'bw'}),
  E('reverse_crunch','Reverse crunch',{m:{lower_abs:1,abs:.4},equip:['bw'],reps:[12,20],rest:60,load:'bw'}),
  E('ab_wheel','Ab rollout',{m:{abs:1,lower_abs:.6,lats:.3},equip:['bw'],reps:[8,15],rest:75,load:'bw'}),
  E('cable_crunch','Cable crunch',{m:{abs:1},equip:['cable'],where:'school',reps:[10,15],rest:75}),
  E('weighted_crunch','Weighted crunch',{m:{abs:1},equip:['db'],reps:[12,18],rest:60}),
  E('plank','Plank',{m:{abs:1,lower_abs:.4,obliques:.4},equip:['bw'],reps:[30,60],rest:60,load:'time'}),
  E('side_plank','Side plank',{m:{obliques:1,abs:.4},equip:['bw'],reps:[25,50],rest:45,load:'time',uni:true}),
  E('russian_twist','Russian twist',{m:{obliques:1,abs:.4},equip:['db'],reps:[16,28],rest:60}),
  E('pallof','Pallof press',{m:{obliques:1,abs:.5},equip:['band','cable'],reps:[10,15],rest:60,uni:true}),
  E('dead_bug','Dead bug',{m:{lower_abs:1,abs:.5},equip:['bw'],reps:[10,16],rest:45,load:'bw'}),

  /* ---------- power / athletic (school) ---------- */
  E('clean','Power clean',{m:{traps:1,quads:.8,glutes:.8,hams:.6,lower_back:.6},equip:['platform','bar'],where:'school',cat:'power',reps:[2,4],rest:210}),
  E('hang_clean','Hang clean',{m:{traps:1,quads:.7,glutes:.7,hams:.5},equip:['platform','bar'],where:'school',cat:'power',reps:[2,4],rest:180}),
  E('box_jump','Box jump',{m:{quads:.8,glutes:.8,calves:.6},equip:['box'],where:'school',cat:'power',reps:[3,5],rest:120,load:'bw'}),
  E('broad_jump','Broad jump',{m:{glutes:1,quads:.8,hams:.6},equip:['field'],where:'school',cat:'power',reps:[3,5],rest:120,load:'dist'}),
  E('vert_test','Vertical jump test',{m:{quads:.5,glutes:.5,calves:.4},equip:['field'],where:'school',cat:'test',reps:[1,3],rest:150,load:'dist'}),
  E('dash10','10-yard dash',{m:{quads:.6,glutes:.8,hams:.8,calves:.5},equip:['field'],where:'school',cat:'test',reps:[1,1],rest:180,load:'time'}),
  E('sprint','Sprint repeats',{m:{hams:1,glutes:.8,quads:.6,calves:.5},equip:['field'],where:'school',cat:'conditioning',reps:[1,1],rest:150,load:'dist'}),
  E('agility','Agility / ladder work',{m:{calves:.6,quads:.5,glutes:.5},equip:['field'],where:'school',cat:'conditioning',reps:[1,1],rest:60,load:'time'}),
  E('sled','Sled push',{m:{quads:1,glutes:.9,calves:.5},equip:['field'],where:'school',cat:'conditioning',reps:[1,1],rest:120,load:'dist'}),
  E('mtb','Mountain bike ride',{m:{quads:.8,glutes:.6,hams:.5,calves:.5},equip:['bike'],cat:'conditioning',reps:[1,1],rest:0,load:'time'}),

  /* ---------- neck / misc ---------- */
  E('neck_iso','Neck isometric',{m:{neck:1},equip:['bw'],reps:[20,40],rest:45,load:'time'}),
  E('clean_pull','Clean pull',{m:{traps:1,glutes:.8,hams:.8,lower_back:.8,quads:.5},equip:['bar'],reps:[3,5],rest:150,cat:'power'}),
  E('sl_oh_rdl','Single-leg overhead RDL',{m:{hams:1,glutes:.8,lower_back:.5,abs:.4},equip:['db'],reps:[6,10],rest:90}),
  E('ghd_ext','GHD back extension',{m:{lower_back:1,glutes:.7,hams:.6},equip:['bw'],reps:[8,15],rest:90}),
  E('agility','Agility / plyos',{m:{quads:.6,glutes:.6,calves:.6,hams:.4},equip:['bw'],reps:[1,1],rest:120,load:'dist'}),
  E('farmer','Farmer carry',{m:{traps:1,forearms:1,abs:.5},equip:['db'],reps:[1,1],rest:90,load:'dist'}),
];

export const byId = id=>EXERCISES.find(e=>e.id===id);

export function available(inv, where){
  const have = new Set(inv.have||[]);
  return EXERCISES.filter(e=>{
    if(where==='home'  && e.where==='school') return false;
    if(where==='school') return true;              // school has everything
    return (e.equip||[]).every(q=>have.has(q));
  });
}

/* fractional weekly set volume per muscle from a list of sessions */
export function volumeByMuscle(sessions){
  const out = {};
  for(const s of sessions){
    for(const entry of (s.exercises||[])){
      const ex = byId(entry.exId); if(!ex) continue;
      const done = (entry.sets||[]).filter(st=>st.done).length;
      if(!done) continue;
      for(const [m,frac] of Object.entries(ex.m)){
        out[m] = (out[m]||0) + done*frac;
      }
    }
  }
  return out;
}

/* group-level rollup for the body map */
export function volumeByGroup(vol){
  const out = {};
  for(const [m,v] of Object.entries(vol)){
    const g = MUSCLES[m]?.group; if(!g) continue;
    out[g] = (out[g]||0)+v;
  }
  return out;
}

/* Epley 1RM — the standard estimate, good to ~10 reps */
export function e1rm(weight, reps){
  if(!weight||!reps) return 0;
  if(reps===1) return weight;
  return Math.round(weight*(1+reps/30));
}

/* what loads can he actually build at home? */
export function loadablePlates(inv){
  const out = new Set([0]);
  const plates = inv.plates||{};
  const pairs = [];
  for(const [w,n] of Object.entries(plates)){
    const perSide = Math.floor(Number(n)/2);
    for(let i=0;i<perSide;i++) pairs.push(Number(w));
  }
  // subset sums of pairs (x2 for both sides)
  const seen = new Set([0]);
  for(const p of pairs){
    for(const v of [...seen]) seen.add(v+p);
  }
  for(const v of seen) out.add(v*2);
  return [...out].sort((a,b)=>a-b);
}

export function nearestLoad(target, barWeight, inv){
  const opts = loadablePlates(inv).map(p=>p+barWeight);
  let best = opts[0];
  for(const o of opts) if(Math.abs(o-target)<Math.abs(best-target)) best=o;
  return best;
}
