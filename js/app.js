/* ===== app.js — boot, lock, routing, shared UI ===== */

import * as S from './store.js';
import * as Auth from './auth.js';
import {HOME_DEFAULT} from './exercises.js';
import {METER_CSS, TABLE_CSS, hydrateCharts} from './charts.js';
import {Camera, Tilt, savePhoto, ghostFor, urlFor, POSES, TT_ANGLES, poseName} from './photos.js';

import {renderToday}   from './view-today.js';
import {renderTrain}   from './view-train.js';
import {renderPhotos}  from './view-photos.js';
import {renderBody}    from './view-body.js';
import {renderMe}      from './view-me.js';

/* inject component CSS from the chart module */
const st = document.createElement('style');
st.textContent = METER_CSS + TABLE_CSS;
document.head.appendChild(st);

export const $  = (s,r=document)=>r.querySelector(s);
export const $$ = (s,r=document)=>[...r.querySelectorAll(s)];

/* ---------- toast ---------- */
let toastT;
export function toast(msg, ms=2100){
  const t = $('#toast');
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(()=>t.classList.remove('on'), ms);
}

/* ---------- bottom sheet ---------- */
export function sheet(html, {onOpen}={}){
  const s = $('#sheet'), c = $('#sheet-content');
  c.innerHTML = html;
  s.classList.add('on');
  hydrateCharts(c);
  onOpen?.(c);
  return c;
}
export function closeSheet(){ $('#sheet').classList.remove('on'); $('#sheet-content').innerHTML=''; }
$('#sheet').addEventListener('click', e=>{ if(e.target.id==='sheet') closeSheet(); });

/* ---------- app state ---------- */
export const state = {
  date: S.today(),
  inv: HOME_DEFAULT,
  profile: {heightIn:68, weightLb:151, age:15},
  bodyTab: 'me',
  baselines: {},      /* tested numbers, keyed by lift */
  adjust: {},         /* his own "that was too heavy" correction, per exercise */
};

export async function loadState(){
  /* the logger's plate hint needs the inventory synchronously while building
     markup; keep a live reference rather than threading it through */
  state.inv     = await S.setting('inventory', HOME_DEFAULT);
  state.profile = await S.setting('profile', {heightIn:68, weightLb:151, age:15, name:''});
  state.date    = S.today();
  window.__forgeState = state;
  state.adjust  = await S.setting('adjust', {});
  await loadBaselines();
}
export async function loadBaselines(){
  const {prsToBaselines} = await import('./program.js');
  state.baselines = prsToBaselines(await S.DB.all('prs'));
  return state.baselines;
}
/* He tells the app a prescription was wrong; it shifts that lift from now on.
   Capped at +-30% so one bad day cannot wreck a lift's progression. */
export async function nudgeLoad(exId, dir){
  const cur  = Number(state.adjust[exId]) || 0;
  const next = Math.max(-0.3, Math.min(0.3, cur + dir*0.07));
  state.adjust = {...state.adjust, [exId]: +next.toFixed(3)};
  await S.saveSetting('adjust', state.adjust);
  return next;
}
export async function saveInv(inv){ state.inv = inv; await S.saveSetting('inventory', inv); }
export async function saveProfile(p){ state.profile = {...state.profile, ...p}; await S.saveSetting('profile', state.profile); }

/* ---------- routing ---------- */
const VIEWS = {
  today:  {el:'#v-today',  render:renderToday},
  train:  {el:'#v-train',  render:renderTrain},
  photos: {el:'#v-photos', render:renderPhotos},
  body:   {el:'#v-body',   render:renderBody},
  me:     {el:'#v-me',     render:renderMe},
};
let current = 'today';

export async function go(name, opts={}){
  if(!VIEWS[name]) return;
  current = name;
  $$('.view').forEach(v=>v.classList.remove('active'));
  $(VIEWS[name].el).classList.add('active');
  $$('#tabbar button').forEach(b=>b.classList.toggle('on', b.dataset.v===name));
  window.scrollTo({top:0});
  await VIEWS[name].render(opts);
  hydrateCharts($(VIEWS[name].el));
}
export const refresh = (opts={}) => go(current, opts);

$$('#tabbar button').forEach(b=>b.addEventListener('click', ()=>go(b.dataset.v)));
$('#t-lock')?.addEventListener('click', ()=>{ Auth.lockNow(); showLock(); });

$('#bd-tabs')?.addEventListener('click', e=>{
  const b = e.target.closest('[data-bt]'); if(!b) return;
  state.bodyTab = b.dataset.bt;
  $$('#bd-tabs button').forEach(x=>x.classList.toggle('on', x===b));
  go('body');
});

/* ============ LOCK SCREEN ============ */
let pinBuf = '', pinMode = 'enter', pinFirst = '';

function paintDots(){
  $$('#pindots i').forEach((el,i)=>el.classList.toggle('on', i<pinBuf.length));
}
function lockMsg(title, sub){
  $('#lock-title').textContent = title;
  $('#lock-sub').textContent = sub;
}

export function showLock(){
  pinBuf=''; paintDots();
  document.body.classList.add('locked');
  $('#lock').classList.add('on');
  $('#app').classList.add('hide');
  $('#tabbar').classList.add('hide');
}
async function unlocked(){
  Auth.markUnlocked();
  document.body.classList.remove('locked');
  $('#lock').classList.remove('on');
  $('#app').classList.remove('hide');
  $('#tabbar').classList.remove('hide');
  await loadState();
  await go('today');
  S.requestPersistence();
}

async function pinSubmit(){
  if(pinMode==='set'){
    pinFirst = pinBuf; pinBuf=''; paintDots();
    pinMode = 'confirm';
    lockMsg('Confirm your PIN','Type the same four digits again.');
    return;
  }
  if(pinMode==='confirm'){
    if(pinBuf !== pinFirst){
      pinBuf=''; paintDots(); pinMode='set'; pinFirst='';
      lockMsg('Those did not match','Pick a four-digit PIN and we will try again.');
      shake(); return;
    }
    await Auth.setPin(pinBuf);
    toast('PIN set');
    await unlocked();
    await offerFaceId();
    return;
  }
  if(await Auth.checkPin(pinBuf)){ await unlocked(); }
  else { pinBuf=''; paintDots(); shake(); lockMsg('Wrong PIN','Try again.'); }
}
function shake(){
  const l = $('#lock'); l.classList.add('shake');
  setTimeout(()=>l.classList.remove('shake'), 400);
  navigator.vibrate?.(60);
}

$('#keypad').addEventListener('click', async e=>{
  const b = e.target.closest('button[data-k]'); if(!b) return;
  const k = b.dataset.k;
  if(k==='del'){ pinBuf = pinBuf.slice(0,-1); paintDots(); return; }
  if(pinBuf.length>=4) return;
  pinBuf += k; paintDots();
  navigator.vibrate?.(8);
  if(pinBuf.length===4) setTimeout(pinSubmit, 140);
});

$('#k-face').addEventListener('click', async ()=>{
  if(!(await Auth.bioEnrolled())){
    toast('Turn on Face ID under Me → Lock first');
    return;
  }
  if(await Auth.bioUnlock()) await unlocked();
  else toast('Face ID did not match');
});

async function offerFaceId(){
  if(!(await Auth.bioAvailable())) return;
  if(await Auth.bioEnrolled()) return;
  sheet(`<div class="sheet-hd"><h2>Use Face ID?</h2></div>
    <p class="muted" style="margin-top:0">Faster than the PIN. Your PIN keeps working as the backup, and nothing leaves this device either way.</p>
    <button class="btn primary block" id="fid-yes" style="margin-bottom:8px">Turn on Face ID</button>
    <button class="btn ghost block" id="fid-no">Not now</button>`);
  $('#fid-yes').onclick = async ()=>{
    try{ await Auth.bioEnroll(); toast('Face ID on'); }
    catch(e){ toast(e.message||'Could not set up Face ID'); }
    closeSheet();
  };
  $('#fid-no').onclick = closeSheet;
}
export {offerFaceId};

/* ============ CAMERA CONTROLLER ============ */
const cam = { camera:null, tilt:null, queue:[], i:0, ghostOn:true, timer:10, busy:false };

export async function openCamera({queue, date=S.today(), sessionId=null}){
  cam.queue = queue; cam.i = 0; cam.date = date; cam.sessionId = sessionId;
  $('#camwrap').classList.add('on');
  cam.camera = new Camera($('#camvideo'));
  try{ await cam.camera.start('environment'); }
  catch(e){
    $('#camwrap').classList.remove('on');
    toast('No camera access. Allow the camera in Safari settings.');
    return;
  }
  $('#camvideo').style.transform = cam.camera.mirrored ? 'scaleX(-1)' : '';
  cam.tilt = new Tilt(({beta,gamma,level})=>{
    $('#cam-tilt').textContent = level ? '● level' : `tilt ${Math.round(beta-90)}° / ${Math.round(gamma)}°`;
    $('#cam-tilt').style.color = level ? '#c6ff3d' : 'rgba(255,255,255,.7)';
  });
  cam.tilt.start();
  await paintCamStep();
}

function closeCamera(){
  cam.camera?.stop(); cam.tilt?.stop();
  $('#camwrap').classList.remove('on');
  refresh();
}
$('#cam-close').onclick = closeCamera;

$('#cam-flip').onclick = async ()=>{
  const next = cam.camera.facing==='environment' ? 'user' : 'environment';
  await cam.camera.start(next);
  $('#camvideo').style.transform = cam.camera.mirrored ? 'scaleX(-1)' : '';
};
$('#cam-ghost-t').onclick = ()=>{
  cam.ghostOn = !cam.ghostOn;
  $('#cam-ghost-t').textContent = cam.ghostOn ? 'Ghost on' : 'Ghost off';
  $('#ghost').style.display = cam.ghostOn ? '' : 'none';
};
$('#cam-timer').onclick = ()=>{
  cam.timer = cam.timer===10 ? 3 : cam.timer===3 ? 0 : 10;
  $('#cam-timer').textContent = cam.timer ? cam.timer+'s' : 'off';
};

async function paintCamStep(){
  const step = cam.queue[cam.i];
  if(!step){ closeCamera(); toast('Photo set done'); return; }
  const label = step.phase==='tt' ? `360 · ${step.angle}°` : `${step.phase==='pre'?'Before':'After'} · ${poseName(step.pose)}`;
  $('#cam-label').textContent = label;
  $('#cam-hint').textContent = step.phase==='tt'
    ? `Turn ${step.angle}° clockwise from facing the camera`
    : (POSES.find(p=>p.id===step.pose)?.hint || '');
  $('#cam-queue').innerHTML = cam.queue.map((q,i)=>
    `<span class="chip ${i===cam.i?'on soft':''}" style="font-size:11px;padding:4px 9px">${
      q.phase==='tt' ? q.angle+'°' : poseName(q.pose).split(' ')[0]
    }</span>`).join('');

  const g = await ghostFor({...step, excludeDate:cam.date});
  const img = $('#ghost');
  if(g && cam.ghostOn){ img.src = urlFor(g.blob, g.id); img.style.display=''; }
  else { img.removeAttribute('src'); img.style.display='none'; }
}

$('#shutter').onclick = async ()=>{
  if(cam.busy) return;
  cam.busy = true;
  const sh = $('#shutter');
  try{
    if(cam.timer){
      for(let n=cam.timer; n>0; n--){
        sh.textContent = n;
        sh.style.cssText += 'display:grid;place-items:center;color:#000;font-size:28px;font-weight:800;';
        navigator.vibrate?.(n<=3?80:20);
        await new Promise(r=>setTimeout(r,1000));
      }
      sh.textContent=''; sh.style.color='';
    }
    const step = cam.queue[cam.i];
    const src = cam.camera.snapshotSource();
    await savePhoto({date:cam.date, phase:step.phase, pose:step.pose, angle:step.angle??null,
                     sessionId:cam.sessionId, source:src});
    navigator.vibrate?.(40);
    document.body.style.background='#fff';
    setTimeout(()=>document.body.style.background='', 70);
    cam.i++;
    await paintCamStep();
  }catch(e){ toast('Capture failed: '+(e.message||e)); }
  finally{ cam.busy=false; }
};

/* ---------- queue builders ---------- */
export const queueStandard = phase => POSES.map(p=>({phase, pose:p.id}));
export const queueTurntable = () => TT_ANGLES.map(a=>({phase:'tt', angle:a}));
export const queueOne = (phase,pose) => [{phase,pose}];

/* ============ BOOT ============ */
async function boot(){
  if('serviceWorker' in navigator && location.protocol!=='file:'){
    /* When a new service worker takes over, the page is still running whatever
       JavaScript the OLD worker handed it at load time. Reload once, so an
       update actually takes effect instead of sitting there invisible. */
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', ()=>{
      if(reloading) return;
      reloading = true;
      location.reload();
    });
    navigator.serviceWorker.register('sw.js').then(reg=>{
      reg.addEventListener('updatefound', ()=>{
        const sw = reg.installing;
        sw?.addEventListener('statechange', ()=>{
          if(sw.state === 'installed' && navigator.serviceWorker.controller) sw.postMessage('skip');
        });
      });
      /* check for a new build every time the app is opened or comes back */
      reg.update().catch(()=>{});
      document.addEventListener('visibilitychange', ()=>{
        if(document.visibilityState === 'visible') reg.update().catch(()=>{});
      });
    }).catch(()=>{});
  }
  const bio = await Auth.bioAvailable();
  $('#k-face').classList.toggle('hide', !bio);

  if(!(await Auth.hasPin())){
    pinMode = 'set';
    lockMsg('Set a four-digit PIN','This locks the app. Everything stays on this device.');
    return;
  }
  if(Auth.isUnlocked()){ await unlocked(); return; }
  pinMode = 'enter';
  lockMsg('Enter your PIN','Everything in here stays on this device.');
  if(await Auth.bioEnrolled()){
    if(await Auth.bioUnlock()) await unlocked();
  }
}

document.addEventListener('visibilitychange', ()=>{
  if(document.hidden) return;
  if(!$('#app').classList.contains('hide') && !Auth.isUnlocked()) showLock();
  else Auth.touchUnlocked();
});
document.addEventListener('pointerdown', ()=>Auth.touchUnlocked(), {passive:true});

boot();
