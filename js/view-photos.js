/* ===== view-photos.js ===== */
import * as S from './store.js';
import {POSES, PHASES, TT_ANGLES, KIT, poseName, phaseName, todayChecklist, urlFor, deletePhoto} from './photos.js';
import {trainsLower} from './workouts.js';
import {byId} from './exercises.js';

const esc = s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

export async function renderPhotos(){
  const app = await import('./app.js');
  const {state,$,sheet,closeSheet,toast,refresh,openCamera,queueStandard,queueTurntable,queueOne} = app;
  const date = state.date;

  const chk   = await todayChecklist(date, {lower: trainsLower(date, byId)});
  const dates = (await S.photoDates()).reverse();
  const total = await S.DB.count('photos');

  $('#ph-sub').textContent = `${total} shots · ${dates.length} session${dates.length===1?'':'s'}`;

  /* ---- today ---- */
  const grid = ph => PHASES.map(p=>{
    const cells = chk.poses.map(po=>{
      const row = chk.shots.find(s=>s.phase===p.id && s.pose===po.id);
      return `<div class="ph" data-shot="${p.id}:${po.id}">
        ${row.have ? `<img src="${urlFor(row.rec.thumb, row.rec.id+'t')}" alt="${esc(poseName(po.id))}">`
          : `<div style="display:grid;place-items:center;height:100%;color:var(--txt-faint);font-size:10px;
               font-weight:650;text-align:center;padding:6px;line-height:1.3">${esc(po.name)}</div>`}
        ${row.have?`<span class="tag">${esc(po.name.split(' ')[0])}</span>`:''}
      </div>`;
    }).join('');
    return `<div style="margin-bottom:14px">
      <div class="row between" style="margin-bottom:7px">
        <span class="eyebrow">${p.name}<span class="kit">${esc(KIT.upper)}${chk.poses.some(x=>x.region==='lower')?' · legs too':''}</span></span>
        <button class="btn xs ${chk.shots.filter(s=>s.phase===p.id&&s.have).length?'ghost':'primary'}"
          data-set="${p.id}">${chk.shots.filter(s=>s.phase===p.id&&s.have).length?'Reshoot all':'Shoot set'}</button>
      </div>
      <div class="photo-grid">${cells}</div></div>`;
  }).join('');

  const ttCard = `<div class="card">
    <div class="hd"><h3>360 capture</h3>
      <span class="tiny faint">${chk.turntable.have}/${chk.turntable.need} angles</span></div>
    <p class="tiny muted" style="margin:0 0 11px">Twelve shots, 30° apart, same spot, <strong>${esc(chk.turntable.kit)}</strong>. These become the spin-around model on the Body tab — real photos, so it actually looks like you.</p>
    <div class="bar" style="margin-bottom:11px"><i style="width:${chk.turntable.have/chk.turntable.need*100}%"></i></div>
    <button class="btn ${chk.turntable.have?'':'primary'} block" id="ph-tt">
      ${chk.turntable.have>=chk.turntable.need?'Reshoot the 360':chk.turntable.have?'Finish the 360':'Start the 360'}</button>
  </div>`;

  /* ---- past sessions ---- */
  const past = [];
  for(const d of dates.slice(0,14)){
    const rows = await S.photosOn(d);
    const std = rows.filter(r=>r.phase!=='tt');
    const tt  = rows.filter(r=>r.phase==='tt').length;
    past.push(`<div style="margin-bottom:16px">
      <div class="row between" style="margin-bottom:7px">
        <span class="eyebrow">${S.prettyFull(d)}${d===S.today()?' · today':''}</span>
        <span class="tiny faint">${std.length} shots${tt?` · 360 (${tt})`:''}</span>
      </div>
      <div class="photo-grid">
        ${rows.slice(0,12).map(r=>`<div class="ph" data-open="${r.id}">
          <img src="${urlFor(r.thumb, r.id+'t')}" alt="">
          <span class="tag">${r.phase==='tt'?r.angle+'°':phaseName(r.phase).slice(0,3)}</span>
        </div>`).join('')}
      </div></div>`);
  }

  $('#ph-body').innerHTML = `
    <div class="card">
      <div class="hd"><h3>${S.prettyFull(date)}</h3>
        <span class="tiny faint">tap any tile to shoot it</span></div>
      ${grid()}
    </div>
    ${ttCard}
    <div class="card">
      <h3 style="margin-bottom:12px">All sessions</h3>
      ${past.join('') || '<p class="faint tiny">Nothing stored yet.</p>'}
    </div>
    <div class="card">
      <div class="eyebrow">How to make these worth something</div>
      <div class="coach">
        <strong>Same spot, same light, same tilt.</strong> Mark the floor with tape where you stand and
        where the phone goes. Shoot at the same time of day — you look different at 7am and 9pm, and
        that difference is bigger than a week of training.<br><br>
        <strong>Shorts, not underwear.</strong> Roll the waistband to hip level and you get lower abs
        and the full quad, which is all the detail that matters here.<br><br>
        <strong>Don't read week to week.</strong> Compare a month out. Day-to-day noise will lie to you
        in both directions.
      </div>
    </div>`;

  document.querySelectorAll('[data-set]').forEach(b=>b.onclick=()=>
    openCamera({queue:queueStandard(b.dataset.set), date}));
  document.querySelectorAll('[data-shot]').forEach(el=>el.onclick=()=>{
    const [phase,pose] = el.dataset.shot.split(':');
    openCamera({queue:queueOne(phase,pose), date});
  });
  $('#ph-tt').onclick = ()=>openCamera({queue:queueTurntable(), date});
  document.querySelectorAll('[data-open]').forEach(el=>el.onclick=async ()=>{
    const rec = (await S.DB.all('photos')).find(p=>p.id===el.dataset.open);
    if(!rec) return;
    sheet(`<div class="sheet-hd">
        <div><h2 style="font-size:17px">${rec.phase==='tt'?`360 · ${rec.angle}°`:`${phaseName(rec.phase)} · ${poseName(rec.pose)}`}</h2>
          <div class="tiny faint">${S.prettyFull(rec.date)}</div></div>
        <button class="btn xs ghost" id="o-x">Close</button></div>
      <img src="${urlFor(rec.blob, rec.id)}" style="width:100%;border-radius:12px;display:block">
      <button class="btn danger block" id="o-del" style="margin-top:12px">Delete this shot</button>`);
    document.getElementById('o-x').onclick = closeSheet;
    document.getElementById('o-del').onclick = async ()=>{
      await deletePhoto(rec.id); closeSheet(); toast('Deleted'); refresh();
    };
  });
}
