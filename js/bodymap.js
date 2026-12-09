/* ===== bodymap.js — front/back muscle map SVG =====
   Left-side shapes are defined once and mirrored with an SVG transform, so
   the figure stays symmetrical and the file stays readable. Each region
   carries data-m (muscle group) so it can be tinted by volume or soreness
   and tapped for detail. */

const VB = '0 0 200 430';

/* one-sided shapes: [muscleGroup, pathData] */
const FRONT_SIDE = [
  ['traps',     'M88,60 Q72,66 60,78 Q68,86 80,76 Q86,70 88,66 Z'],
  ['shoulders', 'M58,74 Q44,80 42,96 Q42,108 52,112 Q64,110 68,98 Q70,82 58,74 Z'],
  ['chest',     'M72,78 Q88,73 97,80 L97,114 Q82,121 72,110 Q66,94 72,78 Z'],
  ['arms',      'M45,112 Q38,132 42,154 Q52,161 59,152 Q62,128 58,110 Z'],
  ['arms',      'M43,157 Q36,188 38,220 Q48,227 55,218 Q59,186 57,155 Z'],
  ['abs',       'M80,122 L97,122 L97,160 L80,160 Q77,141 80,122 Z'],
  ['abs',       'M82,163 L97,163 L97,199 L86,199 Q81,182 82,163 Z'],
  ['abs',       'M73,124 Q68,152 77,190 L81,190 L79,124 Z'],
  ['glutes',    'M80,200 Q68,208 70,224 L97,224 L97,200 Z'],
  ['legs',      'M78,226 Q66,262 71,312 Q84,321 94,310 Q97,264 96,226 Z'],
  ['legs',      'M86,228 L97,228 L97,268 L89,268 Q84,248 86,228 Z'],
  ['legs',      'M74,334 Q67,360 74,394 Q85,399 91,390 Q93,357 88,334 Z'],
];

const BACK_SIDE = [
  ['traps',     'M88,58 Q70,64 56,80 Q62,100 78,96 Q88,80 88,64 Z'],
  ['shoulders', 'M56,76 Q42,82 40,98 Q41,110 51,114 Q63,111 67,99 Q69,84 56,76 Z'],
  ['arms',      'M44,114 Q37,134 41,156 Q51,163 58,154 Q61,130 57,112 Z'],
  ['arms',      'M42,159 Q35,190 37,222 Q47,229 54,220 Q58,188 56,157 Z'],
  ['back',      'M76,96 Q62,112 66,146 Q80,156 97,150 L97,98 Q86,92 76,96 Z'],
  ['back',      'M78,152 L97,152 L97,180 Q83,182 76,172 Z'],
  ['back',      'M82,182 L97,182 L97,202 L84,202 Q79,192 82,182 Z'],
  ['glutes',    'M78,204 Q64,214 68,236 Q82,246 97,240 L97,204 Z'],
  ['legs',      'M72,242 Q64,274 70,314 Q84,322 94,312 Q97,272 96,242 Z'],
  ['legs',      'M73,334 Q65,360 73,396 Q85,401 91,391 Q94,357 88,334 Z'],
];


/* full-body silhouette (left half, mirrored) — gives the regions something to
   sit on so the figure reads as a body rather than floating blobs */
const SILHOUETTE =
 'M100,54 L88,58 Q74,62 60,74 Q47,82 43,98 Q39,124 37,152 '+
 'Q35,182 33,212 Q32,224 36,231 Q43,236 47,230 Q50,200 53,172 '+
 'Q56,144 60,118 Q64,106 70,112 Q73,130 74,152 Q75,176 73,196 '+
 'Q70,212 67,226 Q64,244 66,272 Q68,298 71,316 Q67,340 65,362 '+
 'Q64,384 68,398 Q62,404 64,410 L90,410 Q94,404 92,396 '+
 'Q89,372 88,348 Q87,326 90,306 Q93,278 95,252 L97,232 L100,232 Z';

const SHELL = [
  'M100,8 a21,21 0 1,0 .1,0 Z',                               /* head */
  'M89,47 L111,47 L111,64 L89,64 Z',                          /* neck */
];

const GROUP_LABEL = {
  chest:'Chest', shoulders:'Shoulders', arms:'Arms', back:'Back',
  traps:'Traps', abs:'Abs', glutes:'Glutes', legs:'Legs',
};

function side(shapes){
  return shapes.map(([m,d],i)=>
    `<path class="mg" data-m="${m}" data-i="${i}" d="${d}"/>`).join('');
}

/* view = 'front' | 'back' */
export function bodySvg(view='front'){
  const shapes = view==='front' ? FRONT_SIDE : BACK_SIDE;
  const body = side(shapes);
  const sil = `<path d="${SILHOUETTE}" class="sil"/>`;
  return `<svg viewBox="${VB}" role="img" aria-label="${view} muscle map">
    <g class="shell">
      ${sil}<g transform="translate(200,0) scale(-1,1)">${sil}</g>
      ${SHELL.map(d=>`<path d="${d}" class="sil"/>`).join('')}
    </g>
    <g class="half-l">${body}</g>
    <g class="half-r" transform="translate(200,0) scale(-1,1)">${body}</g>
  </svg>`;
}

export function bodyMapMarkup(){
  return `<div class="bodymap">
    <div>${bodySvg('front')}<div class="tiny faint" style="text-align:center;padding-top:4px">Front</div></div>
    <div>${bodySvg('back')}<div class="tiny faint" style="text-align:center;padding-top:4px">Back</div></div>
  </div>`;
}

/* ---------- tinting ---------- */
/* volByGroup: {chest: 12.5, ...}  targetByGroup: {chest: 18, ...} */
export function paintVolume(root, volByGroup, targetByGroup){
  root.querySelectorAll('.mg').forEach(el=>{
    const m = el.dataset.m;
    el.classList.remove('t1','t2','t3','sore1','sore2');
    const v = volByGroup[m]||0, t = targetByGroup[m]||12;
    const pct = v/t;
    if(pct >= 0.85)      el.classList.add('t3');
    else if(pct >= 0.45) el.classList.add('t2');
    else if(pct > 0)     el.classList.add('t1');
  });
}

/* highlight exactly what a single session hit */
export function paintSession(root, volByGroup){
  const max = Math.max(1, ...Object.values(volByGroup));
  root.querySelectorAll('.mg').forEach(el=>{
    const m = el.dataset.m;
    el.classList.remove('t1','t2','t3','sore1','sore2');
    const v = volByGroup[m]||0;
    if(!v) return;
    const pct = v/max;
    el.classList.add(pct>=0.66 ? 't3' : pct>=0.33 ? 't2' : 't1');
  });
}

export function paintSoreness(root, soreByGroup){
  root.querySelectorAll('.mg').forEach(el=>{
    const s = soreByGroup[el.dataset.m]||0;
    el.classList.remove('t1','t2','t3','sore1','sore2');
    if(s>=3) el.classList.add('sore2');
    else if(s>=1) el.classList.add('sore1');
  });
}

export function onRegionTap(root, cb){
  root.querySelectorAll('.mg').forEach(el=>{
    el.style.cursor='pointer';
    el.addEventListener('click', ()=>cb(el.dataset.m, GROUP_LABEL[el.dataset.m]||el.dataset.m));
  });
}

export const groupLabel = g => GROUP_LABEL[g] || g;
export const GROUPS = Object.keys(GROUP_LABEL);

export function legend(kind='volume'){
  if(kind==='soreness') return `<div class="legend">
    <span><i style="background:#232833"></i>Fine</span>
    <span><i style="background:rgba(255,179,64,.6)"></i>Sore</span>
    <span><i style="background:rgba(255,95,86,.7)"></i>Very sore</span></div>`;
  return `<div class="legend">
    <span><i style="background:#232833"></i>Untouched</span>
    <span><i style="background:rgba(198,255,61,.3)"></i>Light</span>
    <span><i style="background:rgba(198,255,61,.58)"></i>Building</span>
    <span><i style="background:#c6ff3d"></i>Target hit</span></div>`;
}
