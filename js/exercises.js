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
  /* ---- gaps he called out, plus the ones the library was genuinely missing:
         no direct adductor work existed anywhere, no rotator-cuff work despite
         all the pressing, and no lower-trap work beyond face pulls. ---- */

  // adductors — nothing in the library trained them directly before this
  E('copenhagen_hold','Copenhagen hold',{m:{adductors:1,obliques:.6,abs:.3},equip:['bench','bw'],
    reps:[20,45],rest:60,load:'time',uni:true,
    note:'Side plank with your TOP leg on the bench, bottom leg hanging. Start with the knee on the bench, not the foot — the full-length version is brutally hard and the adductor is the easiest muscle in the body to strain.'}),
  E('copenhagen_raise','Copenhagen lift',{m:{adductors:1,obliques:.5,abs:.3},equip:['bench','bw'],
    reps:[6,12],rest:60,uni:true,load:'bw',
    note:'Same setup, but lift and lower the bottom hip under control. Groin pulls are the most common non-contact injury in field sport — this is the single best protection against them.'}),

  // lower traps / scapular — the half of the upper back nobody trains
  E('prone_y_raise','Prone Y-raise',{m:{traps:1,rear_delts:.6,mid_back:.4},equip:['incline','db'],
    reps:[12,20],rest:60,
    note:'Face down on the incline bench, arms out in a Y, thumbs up. Go LIGHT — 5 to 10 lb. This is lower traps, and they lose to heavier weight every time.'}),
  E('trx_y_raise','TRX / band Y-raise',{m:{traps:1,rear_delts:.6,mid_back:.5},equip:['band'],
    reps:[10,16],rest:60,
    note:'Lean back on the straps, pull into a Y overhead. Squeeze the shoulder blades DOWN, not together — that is the lower trap doing the work.'}),
  E('band_pull_apart','Band pull-apart',{m:{rear_delts:1,traps:.5,mid_back:.4},equip:['band'],
    reps:[15,25],rest:45,
    note:'Arms straight, pull the band to your chest. Cheap, endless, and the best thing you can do between bench sets.'}),

  // rotator cuff — missing entirely, and he presses four days a week
  E('ext_rotation','Dumbbell external rotation',{m:{rear_delts:.7,traps:.3},equip:['db'],
    reps:[12,20],rest:45,uni:true,
    note:'Elbow pinned to your side at 90°, rotate the hand outward. 5 lb is plenty. This is the muscle that keeps your shoulder healthy under all that benching.'}),

  // posterior chain
  E('reverse_hyper','Reverse hyper',{m:{glutes:1,hams:.7,lower_back:.7},equip:['bench','bw'],
    reps:[12,20],rest:75,load:'bw',
    note:'Face down on the bench, hips at the edge, legs hanging. Lift to straight, no higher — arching past flat is where backs get hurt.'}),

  // abs
  E('bb_rollout','Barbell rollout',{m:{abs:1,lower_abs:.6,lats:.4},equip:['bar'],
    reps:[6,12],rest:75,load:'bw',
    note:'The bar with the 25s on it rolls fine. Ribs DOWN and hips tucked the whole way — if your lower back arches you have gone too far out.'}),
  E('hollow_hold','Hollow hold',{m:{abs:1,lower_abs:.8},equip:['bw'],
    reps:[20,50],rest:45,load:'time',
    note:'Lower back pressed flat into the floor. The second it lifts, the set is over — that is the whole exercise.'}),
  E('l_sit','L-sit hang',{m:{lower_abs:1,abs:.7,forearms:.5},equip:['pullup'],
    reps:[10,30],rest:60,load:'time',
    note:'Hang and hold the legs out straight. Knees tucked is the scaled version and still works.'}),

  // chest / delts bodyweight progressions
  E('deficit_pushup','Deficit push-up',{m:{chest:1,front_delts:.5,triceps:.5},equip:['bw','db'],
    reps:[10,20],rest:75,
    note:'Hands on the dumbbells so your chest drops below them. The extra stretch at the bottom is where the growth is.'}),
  E('archer_pushup','Archer push-up',{m:{chest:1,triceps:.5,front_delts:.4},equip:['bw'],
    reps:[5,12],rest:90,uni:true,
    note:'Shift your weight over one arm and keep the other straight. The step between a push-up and a one-arm.'}),
  E('pike_pushup','Pike push-up',{m:{front_delts:1,triceps:.5,side_delts:.3},equip:['bw'],
    reps:[8,15],rest:75,
    note:'Hips high, head to the floor between your hands. Free overhead pressing when the bar feels heavy.'}),

  // arms
  E('spider_curl','Spider curl',{m:{biceps:1},equip:['incline','db'],
    reps:[10,14],rest:60,
    note:'Chest on the incline bench, arms hanging straight down. No swing is physically possible, which is the point.'}),
  E('jm_press','JM press',{m:{triceps:1,chest:.3,front_delts:.2},equip:['ezbar','bench'],
    reps:[8,12],rest:90,
    note:'Half skullcrusher, half close-grip press — lower to the top of your chest with elbows forward. The heaviest triceps builder you can do with a curl bar.'}),
  E('zottman_curl','Zottman curl',{m:{biceps:1,forearms:.8},equip:['db'],
    reps:[10,14],rest:60,
    note:'Curl up palms-up, turn them over at the top, lower palms-down. Two exercises in one rep.'}),
  E('db_pullover','Dumbbell pullover',{m:{lats:.9,chest:.6,triceps:.3},equip:['db','bench'],
    reps:[10,15],rest:75,
    note:'One dumbbell, both hands, lower it back over your head. Hits the lats through a range nothing else you own reaches.'}),
  E('wrist_ext','Wrist extension',{m:{forearms:1},equip:['db'],
    reps:[15,25],rest:45,
    note:'Palms down over your knee, lift the back of the hand. The side of the forearm everybody skips.'}),

  // quads — school does 3x3 front squats, which builds almost no size
  E('reverse_nordic','Reverse Nordic',{m:{quads:1,abs:.4},equip:['bw'],
    reps:[6,12],rest:90,load:'bw',
    note:'Kneel, stay straight from knee to head, lean back as far as you can hold. Brutal quad stretch under load — this is the size work your 3x3 front squats are not doing.'}),
  E('sissy_squat','Sissy squat',{m:{quads:1},equip:['bw'],
    reps:[8,15],rest:75,load:'bw',
    note:'Hold something for balance, drive the knees forward and lean back. All quad, no hip.'}),
  E('sl_calf_raise','Single-leg calf raise',{m:{calves:1},equip:['bw'],
    reps:[12,20],rest:45,uni:true,load:'bw',
    note:'Off a step so the heel drops below the toes. Calves need the stretch far more than the weight.'}),

  // carries
  E('suitcase_carry','Suitcase carry',{m:{obliques:1,forearms:.8,traps:.6,abs:.5},equip:['db'],
    reps:[1,1],rest:75,load:'dist',uni:true,
    note:'One dumbbell, one side, walk without leaning. Your obliques fight the whole way — that is the exercise.'}),
  E('farmer','Farmer carry',{m:{traps:1,forearms:1,abs:.5},equip:['db'],reps:[1,1],rest:90,load:'dist'}),

  /* ---- researched additions (evidence-checked, schema-corrected) ---- */
  E('db_squeeze_press','Dumbbell squeeze press',{m:{chest:1,triceps:0.5,front_delts:0.4},equip:['bench','db'],reps:[8,14],rest:120,cat:'main',note:'Press the dumbbells into each other hard the whole set - the inward squeeze is what makes your 25s feel like 60s.'}),
  E('db_fly_flat','Flat dumbbell fly',{m:{chest:1,front_delts:0.2},equip:['bench','db'],reps:[10,15],rest:90,note:'Lock a soft bend in the elbows and never change it; if the arms straighten and re-bend you\'ve turned it into a bad press.'}),
  E('pecdeck_1arm','Single-arm pec deck',{m:{chest:1,front_delts:0.2},equip:['pecdeck'],reps:[10,15],rest:75,load:'bw',note:'Let the working arm cross past your midline at the finish and brace so the torso doesn\'t rotate with it.'}),
  E('pushup_tempo','4-second eccentric push-up',{m:{chest:1,front_delts:0.4,triceps:0.5,abs:0.3},equip:['bw'],reps:[6,12],rest:90,load:'bw',note:'Count four full seconds down and explode up; if you touch the floor before \'four\' you\'re dropping, not lowering.'}),
  E('pushup_hands_elev','Hands-elevated push-up',{m:{chest:1,front_delts:0.3,triceps:0.4,abs:0.2},equip:['bw','bench'],reps:[12,25],rest:60,load:'bw',note:'Use the lowest surface you can still get 12 clean reps on, then lower the height next week - that\'s the progression, not more reps.'}),
  E('db_floor_press','Dumbbell floor press',{m:{chest:0.8,triceps:1,front_delts:0.4},equip:['db'],reps:[8,14],rest:120,note:'Rest the triceps on the floor for a full count, then drive - the dead stop kills the bounce and loads the lockout.'}),
  E('db_bench_1arm','Single-arm dumbbell bench press',{m:{chest:1,obliques:0.6,abs:0.4,triceps:0.4,front_delts:0.4},equip:['bench','db'],reps:[8,12],rest:105,note:'Brace so hard the free hip never lifts off the bench; if the torso twists at all, go lighter.'}),
  E('plate_squeeze_press','Plate squeeze press (Svend press)',{m:{chest:1,front_delts:0.2},equip:['bw'],reps:[10,20],rest:60,load:'bw',note:'Crush two plates together at chest height, then press slowly straight out - every bit of tension comes from the squeeze, not the weight.'}),
  E('lat_raise_lean','Leaning single-arm lateral raise',{m:{side_delts:1},equip:['db'],reps:[10,16],rest:75,note:'Hold a doorframe and lean about 20 degrees away so the side delt is loaded at the bottom, where a normal raise is free.'}),
  E('lat_raise_side_lying','Side-lying lateral raise',{m:{side_delts:1},equip:['bench','db'],reps:[10,15],rest:75,note:'Start with the dumbbell across your belly - the hardest point is now the first 30 degrees, so don\'t swing out of the bottom.'}),
  E('lat_raise_iso','Lateral raise iso hold',{m:{side_delts:1},equip:['db'],reps:[20,45],rest:60,load:'time',note:'Hold both dumbbells at exactly shoulder height with pinkies slightly high, and stop the clock the moment they sag.'}),
  E('db_scaption','Dumbbell scaption raise',{m:{front_delts:0.8,side_delts:0.7,traps:0.4},equip:['db'],reps:[10,15],rest:75,note:'Raise into a wide V about 30 degrees in front of your sides with thumbs up - that\'s the plane the shoulder is built to lift in.'}),
  E('rear_fly_inc','Chest-supported incline rear delt fly',{m:{rear_delts:1,mid_back:0.5,traps:0.3},equip:['incline','db'],reps:[12,20],rest:75,note:'Lead with the pinky and stop when the arms are level with your ears; chest on the pad means no cheating with the lower back.'}),
  E('rear_delt_row','Wide-elbow rear delt row',{m:{rear_delts:1,mid_back:0.7,traps:0.6},equip:['db'],reps:[10,15],rest:90,note:'Flare the elbows to 90 degrees and row toward your collarbone, not your hips - elbow path is the only thing making this rear delts instead of lats.'}),
  E('cuban_press','Cuban press',{m:{rear_delts:0.8,traps:0.6,side_delts:0.5,front_delts:0.4},equip:['db'],reps:[8,12],rest:90,note:'Row, rotate the forearms up slowly, then press; if the hands flip up fast it\'s too heavy for the rotator cuff half of the lift.'}),
  E('db_z_press','Z press (seated on floor)',{m:{front_delts:1,abs:0.6,triceps:0.5,side_delts:0.4},equip:['db'],reps:[6,12],rest:150,cat:'main',note:'Legs straight on the floor and press without leaning back - no leg drive means front delts and abs do all of it.'}),
  E('db_ohp_1arm','Standing single-arm overhead press',{m:{front_delts:1,obliques:0.6,triceps:0.5,abs:0.4,side_delts:0.4},equip:['db'],reps:[8,12],rest:120,note:'Squeeze the opposite glute and keep the free hand off your hip so the ribcage can\'t shift sideways under the press.'}),
  E('hspu_wall','Wall handstand push-up',{m:{front_delts:1,triceps:0.7,side_delts:0.4,traps:0.3},equip:['bw'],reps:[3,8],rest:150,cat:'main',load:'bw',note:'Head and hands make a triangle at the bottom, and you finish by pushing the floor away and shrugging up into the top.'}),
  E('pseudo_planche_pushup','Pseudo planche push-up',{m:{front_delts:1,chest:0.6,abs:0.5,triceps:0.4},equip:['bw'],reps:[5,12],rest:90,load:'bw',note:'Hands by your waist with fingers turned out, then lean the shoulders past your hands - the further the lean, the more it becomes front delts.'}),
  E('scap_pullup','Scapular pull-up',{m:{traps:1,lats:0.6,mid_back:0.5},equip:['pullup'],reps:[8,15],rest:60,load:'bw',note:'Arms stay straight - you only pull the shoulder blades down and the chest up an inch, which is the lower-trap piece everyone skips.'}),
  E('pullup_neg','Negative pull-up',{m:{lats:1,biceps:0.6,mid_back:0.4,forearms:0.4},equip:['pullup'],reps:[4,8],rest:120,load:'bw',note:'Jump to the top and take five seconds down with the elbows driving toward your ribs, fighting hardest in the last few inches.'}),
  E('pullup_iso_hold','Chin-over-bar hold',{m:{lats:1,biceps:0.6,forearms:0.5,mid_back:0.4},equip:['pullup'],reps:[15,40],rest:90,load:'time',note:'Chin above the bar and chest touching it; the set ends the second your chest drifts away, not when your chin drops.'}),
  E('pullup_towel','Towel-grip pull-up',{m:{lats:1,forearms:1,biceps:0.5,mid_back:0.4},equip:['pullup'],reps:[4,8],rest:120,load:'bw',note:'Grip low on the towels with straight wrists - your hands will quit before your lats, and that\'s the point.'}),
  E('commando_pullup','Commando pull-up',{m:{lats:1,biceps:0.6,obliques:0.5,mid_back:0.4},equip:['pullup'],reps:[5,10],rest:120,load:'bw',note:'Straddle the bar and pull your head to alternating sides while keeping the shoulders square instead of twisting the whole body.'}),
  E('ez_row','EZ-bar bent-over row',{m:{mid_back:1,lats:0.8,biceps:0.4,lower_back:0.4,rear_delts:0.3},equip:['ezbar'],reps:[6,10],rest:150,cat:'main',note:'Torso at 45 degrees, pull the bar into your lower ribs and hold a half count there; the 45 lb bar alone is already a real row.'}),
  E('db_row_chest_sup','Chest-supported incline dumbbell row',{m:{mid_back:1,lats:0.8,rear_delts:0.4,biceps:0.4,traps:0.4},equip:['incline','db'],reps:[10,15],rest:105,note:'Chest glued to the pad, row toward your hips and let the shoulder blades actually move - no body english is available, which is why it works.'}),
  E('overhead_shrug','Overhead shrug',{m:{traps:1,side_delts:0.3},equip:['bar'],reps:[10,15],rest:75,note:'Lock the elbows straight overhead and shrug the bar toward the ceiling - if the elbows bend it became a press.'}),
  E('shrug_hold','Loaded shrug hold',{m:{traps:1,forearms:0.7},equip:['db'],reps:[20,45],rest:75,load:'time',note:'Shrug as high as you physically can and hold there; the clock starts at the top and ends when the shoulders sink.'}),
  E('db_high_pull','Dumbbell high pull',{m:{traps:1,side_delts:0.7,rear_delts:0.4,mid_back:0.4},equip:['db'],reps:[8,12],rest:90,note:'Snap the hips, then throw the elbows high and outside - the arms finish the pull, they don\'t start it.'}),
  E('drag_curl','EZ-bar drag curl',{m:{biceps:1,forearms:0.3},equip:['ezbar'],reps:[8,12],rest:90,note:'Drag the bar up your shirt with the elbows travelling back behind you; any forward elbow swing shifts the work off the biceps.'}),
  E('reverse_curl','Reverse curl',{m:{forearms:1,biceps:0.6},equip:['ezbar'],reps:[10,15],rest:75,note:'Knuckles up and wrists locked flat - go light enough that the wrists never roll under, because this is for forearm thickness.'}),
  E('cross_hammer','Cross-body hammer curl',{m:{biceps:1,forearms:0.5},equip:['db'],reps:[10,14],rest:75,note:'Bring the dumbbell across to the opposite pec with the elbow pinned to your side to load the long head and the brachialis under it.'}),
  E('curl_iso_hold','Curl iso hold at 90 degrees',{m:{biceps:1,forearms:0.4},equip:['ezbar'],reps:[20,45],rest:60,load:'time',note:'Freeze the forearms at exactly 90 degrees with elbows on your ribs; a few degrees of drift makes it easy, so watch it in a mirror.'}),
  E('db_preacher_1arm','Single-arm dumbbell preacher curl',{m:{biceps:1},equip:['preacher','db'],reps:[10,14],rest:75,note:'Let the arm straighten fully at the bottom before the next rep - the pad blocks cheating and full extension is where the growth is.'}),
  E('pushup_diamond','Diamond push-up',{m:{triceps:1,chest:0.6,front_delts:0.3},equip:['bw'],reps:[8,18],rest:75,load:'bw',note:'Index fingers and thumbs touching under your sternum, elbows brushing your ribs on the way down.'}),
  E('tate_press','Tate press',{m:{triceps:1},equip:['bench','db'],reps:[10,15],rest:75,note:'Elbows flared, palms facing forward, lower the dumbbells to your chest in an arc while the upper arms stay still.'}),
  E('oh_ext_ez','Seated EZ-bar overhead extension',{m:{triceps:1},equip:['ezbar','bench'],reps:[8,14],rest:105,note:'Get the bar as deep behind your head as your shoulders allow before pressing - that bottom stretch is where the long head grows.'}),
  E('sphinx_pushup','Sphinx push-up',{m:{triceps:1,abs:0.6,chest:0.3},equip:['bw'],reps:[6,12],rest:90,load:'bw',note:'From a forearm plank, press up onto your hands by straightening the elbows only - the hips stay in a line, no piking.'}),
  E('bench_dip_elev','Feet-elevated bench dip',{m:{triceps:1,chest:0.4,front_delts:0.4},equip:['bench','bw'],reps:[10,18],rest:90,load:'bw',note:'Keep the hips scraping the bench and stop when the upper arms reach parallel; drifting away from the bench is what hurts shoulders.'}),
  E('hollow_rock','Hollow rock',{m:{abs:1,lower_abs:0.8},equip:['bw'],reps:[15,30],rest:60,load:'bw',note:'Rock from the shoulders as one rigid piece like a rocking chair; piked hips or scissoring legs mean you\'ve lost the position.'}),
  E('hang_lsit','Hanging L-sit hold',{m:{lower_abs:1,abs:0.7,lats:0.5,forearms:0.5},equip:['pullup'],reps:[10,30],rest:75,load:'time',note:'Pull the shoulders down away from your ears and hold the legs at 90 degrees by tucking the pelvis, not arching the back.'}),
  E('toes_to_bar','Toes to bar',{m:{lower_abs:1,abs:0.8,lats:0.5,hams:0.3},equip:['pullup'],reps:[5,12],rest:90,load:'bw',note:'Start each rep by pulling the pelvis toward your ribs rather than kicking the feet up - strict and slow beats kipping for abs.'}),
  E('windshield_wiper','Hanging windshield wiper',{m:{obliques:1,lower_abs:0.8,abs:0.5},equip:['pullup'],reps:[6,12],rest:90,load:'bw',note:'Get the legs up first, then rotate side to side under control - the lower you take them, the longer the lever, so keep the range honest.'}),
  E('lying_leg_raise','Lying leg raise',{m:{lower_abs:1,abs:0.5},equip:['bw'],reps:[12,20],rest:60,load:'bw',note:'Tuck the pelvis until your lower back touches the floor before the legs move, and stop just above the floor instead of resting.'}),
  E('decline_reverse_crunch','Incline reverse crunch',{m:{lower_abs:1,abs:0.8,obliques:0.3},equip:['incline'],reps:[10,18],rest:75,load:'bw',note:'Head high on the incline, curl the hips toward your chest until the tailbone leaves the pad - this version tests among the highest for lower abs.'}),
  E('decline_situp','Weighted decline sit-up',{m:{abs:1,lower_abs:0.4,obliques:0.3},equip:['incline','db'],reps:[10,15],rest:90,note:'Hold a plate on your chest and curl the spine up one segment at a time instead of hinging at the hips like a seesaw.'}),
  E('v_up','V-up',{m:{abs:1,lower_abs:0.8},equip:['bw'],reps:[10,18],rest:60,load:'bw',note:'Legs and torso rise at the same time and lower at the same speed - no slamming the heels down to bounce the next rep.'}),
  E('db_side_bend','Dumbbell side bend',{m:{obliques:1,lower_back:0.3},equip:['db'],reps:[12,20],rest:60,note:'One dumbbell only, bend straight sideways with zero forward lean or twist, and come up by crunching the side.'}),
  E('dragon_flag','Dragon flag',{m:{abs:1,lower_abs:1,lower_back:0.5},equip:['bw','bench'],reps:[4,10],rest:120,load:'bw',note:'Grip behind your head and stay one rigid plank from shoulders to toes, lowering only as far as you can go without the hips folding.'}),
  E('hang_knee_oblique','Hanging oblique knee raise',{m:{obliques:1,lower_abs:0.9,abs:0.5},equip:['pullup'],reps:[8,14],rest:75,load:'bw',note:'Drive the knees up toward one armpit while the shoulders stay facing forward, so the twist comes from the waist and not from swinging.'}),
  E('sl_rdl','Single-leg dumbbell RDL',{m:{hams:1,glutes:0.8,lower_back:0.4,obliques:0.3},equip:['db'],reps:[8,12],rest:105,note:'Push the free heel back at the wall behind you and keep the hips square; the standing hamstring should feel ready to tear.'}),
  E('split_squat','Dumbbell split squat',{m:{quads:1,glutes:0.7,adductors:0.3},equip:['db'],reps:[8,14],rest:105,note:'Both feet stay planted and the back knee drops straight down under your hips instead of the front knee drifting forward.'}),
  E('reverse_lunge','Reverse lunge',{m:{glutes:1,quads:0.8,hams:0.4},equip:['db'],reps:[10,14],rest:105,note:'Step back and sit into the front hip with the front shin near vertical - that shin angle is what makes it a glute exercise.'}),
  E('sl_hip_thrust','Single-leg hip thrust',{m:{glutes:1,hams:0.5,abs:0.3},equip:['bench','bw'],reps:[10,15],rest:90,load:'bw',note:'Ribs down, pause a full second at full hip extension, and don\'t let the lower back arch to finish the rep for you.'}),
  E('cable_fly_low','Low-to-high cable fly',{m:{chest:1,front_delts:0.3},equip:['cable'],reps:[12,15],rest:75,where:'school',note:'Start with hands by your hips and finish in front of your collarbones like you\'re zipping a jacket - the upward path is what hits upper chest.'}),
  E('cable_lat_raise','Cable lateral raise',{m:{side_delts:1},equip:['cable'],reps:[12,18],rest:75,where:'school',note:'Run the low cable behind your back and lead with the elbow, so the side delt is loaded at the bottom where dumbbells give you nothing.'}),
  E('cable_pushdown','Cable triceps pushdown',{m:{triceps:1},equip:['cable'],reps:[10,15],rest:60,where:'school',note:'Pin the elbows to your sides and only open the forearms; lean in slightly instead of using bodyweight to shove the stack down.'}),
  E('cable_oh_ext','Overhead cable extension',{m:{triceps:1},equip:['cable'],reps:[10,15],rest:75,where:'school',note:'Step far enough from the stack that your arms finish fully overhead and behind your head - the long head only grows stretched.'}),
  E('rev_pec_deck','Reverse pec deck',{m:{rear_delts:1,mid_back:0.5,traps:0.3},equip:['machine'],reps:[12,20],rest:60,where:'school',note:'Thumbs pointing back and elbows nearly straight, sweep wide and stop level with your shoulders - rear delts answer to reps, not load.'}),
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

/* Which plates to actually put on the bar. With a 5 lb bar and plates in
   25/15/10/6/2.5, "92 lb" is not obvious arithmetic to do between sets. */
export function plateBreakdown(total, barWeight, inv){
  const perSideTarget = (Number(total) - Number(barWeight)) / 2;
  if(!(perSideTarget > 0)) return {ok:true, perSide:[], short:0};
  const avail = [];
  for(const [w,n] of Object.entries(inv.plates||{})){
    const pairs = Math.floor(Number(n)/2);
    for(let i=0;i<pairs;i++) avail.push(Number(w));
  }
  avail.sort((a,b)=>b-a);
  /* Greedy is wrong here: for 43.5 per side it takes 25+15 and strands, while
     25+10+6+2.5 lands exactly. The plate set is tiny, so search it properly
     and prefer the exact combination with the fewest plates. */
  const EPS = 1e-6;
  let best = null;
  const n = avail.length;
  for(let mask=0; mask < (1<<n); mask++){
    let sum = 0, count = 0;
    for(let i=0;i<n;i++) if(mask & (1<<i)){ sum += avail[i]; count++; }
    if(sum > perSideTarget + EPS) continue;
    const gap = perSideTarget - sum;
    if(!best || gap < best.gap - EPS || (Math.abs(gap-best.gap) < EPS && count < best.count))
      best = {mask, sum, gap, count};
  }
  const perSide = [];
  if(best) for(let i=0;i<n;i++) if(best.mask & (1<<i)) perSide.push(avail[i]);
  perSide.sort((a,b)=>b-a);
  return {ok: !best || best.gap < EPS, perSide, short: best ? +best.gap.toFixed(2) : perSideTarget};
}
export function plateText(total, barWeight, inv){
  const b = plateBreakdown(total, barWeight, inv);
  if(!b.perSide.length) return 'empty bar';
  const counts = {};
  for(const w of b.perSide) counts[w] = (counts[w]||0)+1;
  const parts = Object.entries(counts).sort((a,b)=>Number(b[0])-Number(a[0]))
    .map(([w,n]) => n>1 ? `${n}×${w}` : `${w}`);
  return parts.join(' + ') + ' per side' + (b.ok ? '' : ` (${b.short} lb short)`);
}

export function nearestLoad(target, barWeight, inv){
  const opts = loadablePlates(inv).map(p=>p+barWeight);
  let best = opts[0];
  for(const o of opts) if(Math.abs(o-target)<Math.abs(best-target)) best=o;
  return best;
}
