/* ===== photomap.js — the muscle map, on his actual body =====

   He said the 3D figure "needs to be me, not just a random model". The honest
   way to do that is not to fake a scan — it is to put the muscle regions on
   top of his own photograph and let him line them up once.

   So: take the most recent front and back shots, draw the same region paths
   the body map uses over them, and let him drag/scale/stretch until the
   outline sits on his body. The alignment is saved per view, so he does it
   once and every session after that lights up HIS chest, HIS arms.

   Worked muscles pulse. Sore muscles glow amber. Both on the real photo.   */

import { bodySvg } from './bodymap.js';
import { setting, saveSetting } from './store.js';

const KEY = 'photomapFit';

export const DEFAULT_FIT = { x: 0, y: 0, scale: 1, stretch: 1 };

export async function loadFit(){
  const f = await setting(KEY, {});
  return {
    front: { ...DEFAULT_FIT, ...(f.front || {}) },
    back:  { ...DEFAULT_FIT, ...(f.back  || {}) },
  };
}
export async function saveFit(view, fit){
  const cur = await setting(KEY, {});
  await saveSetting(KEY, { ...cur, [view]: fit });
}

export const fitStyle = f =>
  `transform:translate(${f.x}px,${f.y}px) scale(${f.scale*f.stretch},${f.scale});`;

/* One stage: his photo, with the map floating over it. */
export function stageMarkup(view, photoUrl, fit, { calibrating=false } = {}){
  return `<div class="pm-stage ${calibrating?'cal':''}" data-view="${view}">
    ${photoUrl
      ? `<img class="pm-photo" src="${photoUrl}" alt="${view} photo">`
      : `<div class="pm-none">
           <div class="tiny faint">No ${view} photo yet</div>
           <div class="tiny faint" style="margin-top:4px">Shoot one and your body shows up here</div>
         </div>`}
    <div class="pm-overlay" style="${fitStyle(fit)}">${bodySvg(view)}</div>
    ${calibrating ? `<div class="pm-guide"></div>` : ''}
  </div>`;
}

/* Paint the regions: worked muscles pulse, sore muscles sit amber. */
export function paintMap(root, { worked={}, sore={} } = {}){
  root.querySelectorAll('.mg').forEach(el=>{
    const g = el.dataset.m;
    el.classList.remove('pm1','pm2','pm3','pm-sore','pm-pulse');
    const s = Number(sore[g]) || 0;
    if(s >= 2){ el.classList.add('pm-sore'); return; }
    const v = Number(worked[g]) || 0;
    if(v <= 0) return;
    el.classList.add(v >= 8 ? 'pm3' : v >= 4 ? 'pm2' : 'pm1', 'pm-pulse');
    /* stagger so the whole body doesn't throb in lockstep */
    el.style.animationDelay = ((Number(el.dataset.i) || 0) % 7) * 90 + 'ms';
  });
}

/* Drag to move, pinch to scale — and a width control, because a photo of a
   person is never exactly the proportions of a generic outline. */
export function attachCalibration(stage, view, fit, onChange){
  let start = null, pinch = null;
  const overlay = stage.querySelector('.pm-overlay');
  const apply = () => { overlay.style.cssText = fitStyle(fit); onChange?.(fit); };

  const dist = t => Math.hypot(
    t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);

  stage.addEventListener('touchstart', e=>{
    if(e.touches.length === 2){
      pinch = { d: dist(e.touches), s: fit.scale };
      start = null;
    }else if(e.touches.length === 1){
      start = { x: e.touches[0].clientX - fit.x, y: e.touches[0].clientY - fit.y };
    }
  }, {passive:true});

  stage.addEventListener('touchmove', e=>{
    if(pinch && e.touches.length === 2){
      const k = dist(e.touches) / (pinch.d || 1);
      fit.scale = Math.max(0.4, Math.min(2.4, pinch.s * k));
      apply();
    }else if(start && e.touches.length === 1){
      fit.x = e.touches[0].clientX - start.x;
      fit.y = e.touches[0].clientY - start.y;
      apply();
    }
  }, {passive:true});

  stage.addEventListener('touchend', ()=>{ start = null; pinch = null; }, {passive:true});

  /* mouse, so it is testable and works on a laptop */
  stage.addEventListener('pointerdown', e=>{
    if(e.pointerType === 'touch') return;
    stage.setPointerCapture(e.pointerId);
    start = { x: e.clientX - fit.x, y: e.clientY - fit.y };
  });
  stage.addEventListener('pointermove', e=>{
    if(e.pointerType === 'touch' || !start) return;
    fit.x = e.clientX - start.x; fit.y = e.clientY - start.y; apply();
  });
  stage.addEventListener('pointerup', e=>{
    if(e.pointerType === 'touch') return;
    start = null; stage.releasePointerCapture?.(e.pointerId);
  });

  return {
    nudgeScale(d){ fit.scale = Math.max(0.4, Math.min(2.4, fit.scale + d)); apply(); },
    nudgeWidth(d){ fit.stretch = Math.max(0.6, Math.min(1.6, fit.stretch + d)); apply(); },
    reset(){ Object.assign(fit, DEFAULT_FIT); apply(); },
    value: () => ({ ...fit }),
  };
}
