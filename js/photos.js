/* ===== photos.js — capture, alignment, storage =====
   Photos are written straight into IndexedDB as Blobs. They never touch the
   camera roll, never get uploaded, and never leave the device unless you
   explicitly export a backup.

   Consistency is the whole game with progress photos, so capture enforces:
     - a ghost of your last shot in the same pose, to line up against
     - a 3x3 grid and a live tilt readout, so the phone sits the same way
     - a countdown, so the phone can stay propped in one spot
*/

import {DB, uid, today, findPhoto, turntableOn} from './store.js';

/* What he actually wears, which matters more than it sounds: a comparison is
   only honest if the conditions match. Upper sessions are shirt off, shorts on.
   Legs only get photographed on lower days, and the 360 is in tight shorts.    */
export const KIT = {
  upper: 'Shirt off, shorts on',
  lower: 'Shorts on',
  tt:    'Tight shorts',
};

export const POSES = [
  {id:'front_relaxed', name:'Front relaxed',  region:'upper', kit:'upper', hint:'Arms at your sides, stand normal, breathe out.'},
  {id:'front_flexed',  name:'Front flexed',   region:'upper', kit:'upper', hint:'Chest and arms tight, abs braced.'},
  {id:'back_relaxed',  name:'Back relaxed',   region:'upper', kit:'upper', hint:'Face away, arms at your sides.'},
  {id:'back_flexed',   name:'Back flexed',    region:'upper', kit:'upper', hint:'Spread the lats, squeeze the traps.'},
  {id:'side_l',        name:'Left side',      region:'upper', kit:'upper', hint:'Left shoulder to the camera, arm hanging.'},
  {id:'side_r',        name:'Right side',     region:'upper', kit:'upper', hint:'Right shoulder to the camera, arm hanging.'},
  /* lower-body poses only come up on leg days, when the shorts are on anyway */
  {id:'legs_front',    name:'Legs front',     region:'lower', kit:'lower', hint:'Square on, feet hip width, quads tight.'},
  {id:'legs_back',     name:'Legs back',      region:'lower', kit:'lower', hint:'Face away, feet hip width, glutes and hams squeezed.'},
];

export const PHASES = [
  {id:'pre',  name:'Before'},
  {id:'post', name:'After'},
];
export const TT_ANGLES = [0,30,60,90,120,150,180,210,240,270,300,330];

export const poseName  = id => POSES.find(p=>p.id===id)?.name || id;
export const phaseName = id => id==='tt' ? '360' : (PHASES.find(p=>p.id===id)?.name || id);

/* ---------- image helpers ---------- */
const MAX_EDGE = 1440, THUMB_EDGE = 260;

function drawScaled(src, maxEdge){
  const w = src.videoWidth || src.width, h = src.videoHeight || src.height;
  const scale = Math.min(1, maxEdge/Math.max(w,h));
  const cw = Math.round(w*scale), ch = Math.round(h*scale);
  const c = document.createElement('canvas');
  c.width = cw; c.height = ch;
  c.getContext('2d').drawImage(src, 0, 0, cw, ch);
  return c;
}
const toBlob = (canvas, q=0.86) =>
  new Promise(res=>canvas.toBlob(res, 'image/jpeg', q));

export async function framesFrom(source){
  const full  = await toBlob(drawScaled(source, MAX_EDGE), 0.86);
  const thumb = await toBlob(drawScaled(source, THUMB_EDGE), 0.72);
  return {full, thumb};
}

/* ---------- save ---------- */
export async function savePhoto({date=today(), phase, pose, angle=null, sessionId=null, source}){
  const {full, thumb} = await framesFrom(source);
  const key = phase==='tt' ? `${date}|tt|${angle}` : `${date}|${phase}|${pose}`;
  const existing = (await DB.byIndex('photos','key',key))[0];
  const rec = {
    id: existing?.id || uid(),
    key, date, phase, pose: pose||null, angle,
    sessionId, created: Date.now(),
    blob: full, thumb,
    w: source.videoWidth||source.width, h: source.videoHeight||source.height,
  };
  await DB.put('photos', rec);
  return rec;
}

export async function deletePhoto(id){ return DB.del('photos', id); }

/* ---------- object URL cache (revoke to avoid leaks) ---------- */
const urls = new Map();
export function urlFor(blob, tag){
  const k = tag || blob;
  if(urls.has(k)) return urls.get(k);
  const u = URL.createObjectURL(blob);
  urls.set(k, u);
  return u;
}
export function releaseUrls(){
  for(const u of urls.values()) URL.revokeObjectURL(u);
  urls.clear();
}

/* ---------- camera ---------- */
export class Camera{
  constructor(video){ this.video = video; this.stream = null; this.facing = 'environment'; }

  async start(facing = this.facing){
    this.stop();
    this.facing = facing;
    const tryOne = c => navigator.mediaDevices.getUserMedia(c);
    const prefs = [
      {video:{facingMode:{exact:facing}, width:{ideal:1920}, height:{ideal:2560}}, audio:false},
      {video:{facingMode:facing, width:{ideal:1440}}, audio:false},
      {video:true, audio:false},
    ];
    let err;
    for(const p of prefs){
      try{ this.stream = await tryOne(p); break; }catch(e){ err = e; }
    }
    if(!this.stream) throw err || new Error('No camera available');
    this.video.srcObject = this.stream;
    this.video.playsInline = true;
    this.video.muted = true;
    await this.video.play().catch(()=>{});
    return this.stream;
  }

  stop(){
    if(this.stream){ this.stream.getTracks().forEach(t=>t.stop()); this.stream = null; }
    if(this.video) this.video.srcObject = null;
  }

  get mirrored(){ return this.facing === 'user'; }

  /* capture honoring mirror so a selfie-cam shot isn't flipped vs a rear-cam one */
  snapshotSource(){
    if(!this.mirrored) return this.video;
    const w = this.video.videoWidth, h = this.video.videoHeight;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.translate(w, 0); ctx.scale(-1, 1);
    ctx.drawImage(this.video, 0, 0, w, h);
    return c;
  }
}

/* ---------- tilt (so the phone sits the same way every time) ---------- */
export class Tilt{
  constructor(cb){ this.cb = cb; this._h = e=>this.on(e); this.active = false; }
  async start(){
    if(typeof DeviceOrientationEvent === 'undefined') return false;
    if(DeviceOrientationEvent.requestPermission){
      try{ const r = await DeviceOrientationEvent.requestPermission(); if(r!=='granted') return false; }
      catch(_){ return false; }
    }
    window.addEventListener('deviceorientation', this._h, true);
    this.active = true;
    return true;
  }
  stop(){ window.removeEventListener('deviceorientation', this._h, true); this.active = false; }
  on(e){
    const beta  = e.beta  ?? 0;   // front-back tilt
    const gamma = e.gamma ?? 0;   // left-right tilt
    this.cb({beta, gamma, level: Math.abs(beta-90)<4 && Math.abs(gamma)<4});
  }
}

/* ---------- alignment ghost ---------- */
export async function ghostFor({phase, pose, angle, excludeDate}){
  const all = await DB.all('photos');
  const match = all
    .filter(p => excludeDate ? p.date !== excludeDate : true)
    .filter(p => phase==='tt' ? (p.phase==='tt' && p.angle===angle) : (p.pose===pose && p.phase===phase))
    .sort((a,b)=> a.date<b.date?1:-1);
  return match[0] || null;
}

/* ---------- what's missing today ---------- */
export async function todayChecklist(date=today(), opts={}){
  /* On an upper day there is no point asking for leg shots - the pants stay on
     and nothing below the waist changed. Lower days get the full set. */
  const lower = !!opts.lower;
  const poses = POSES.filter(p=>p.region==='upper' || lower);
  const out = [];
  for(const ph of PHASES){
    for(const po of poses){
      const got = await findPhoto(date, ph.id, po.id);
      out.push({phase:ph.id, pose:po.id, region:po.region, kit:KIT[po.kit], have:!!got, rec:got});
    }
  }
  const tt = await turntableOn(date);
  return {shots:out, poses, need:poses.length,
          turntable:{have:tt.length, need:TT_ANGLES.length, frames:tt, kit:KIT.tt}};
}

/* ---------- grouping for compare ---------- */
export async function byPose(pose, phase){
  const all = await DB.all('photos');
  return all.filter(p=>p.pose===pose && p.phase===phase).sort((a,b)=> a.date<b.date?-1:1);
}
