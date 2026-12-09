/* ===== store.js — IndexedDB data layer =====
   All data (including photos) lives in this origin's IndexedDB on the device.
   Photos are stored as Blobs. They are never written to the camera roll and
   never uploaded anywhere. Export writes a single .json bundle you control. */

const DB_NAME = 'forge';
const DB_VER  = 1;
const STORES = {
  sessions:     { keyPath:'id', idx:[['date','date']] },
  photos:       { keyPath:'id', idx:[['date','date'],['key','key']] },
  measurements: { keyPath:'date' },
  daily:        { keyPath:'date' },
  prs:          { keyPath:'exId' },
  settings:     { keyPath:'k' },
};

let _db = null;

function open(){
  if(_db) return Promise.resolve(_db);
  return new Promise((res,rej)=>{
    const rq = indexedDB.open(DB_NAME, DB_VER);
    rq.onupgradeneeded = e=>{
      const db = e.target.result;
      for(const [name,cfg] of Object.entries(STORES)){
        if(db.objectStoreNames.contains(name)) continue;
        const s = db.createObjectStore(name,{keyPath:cfg.keyPath});
        (cfg.idx||[]).forEach(([n,k])=>s.createIndex(n,k));
      }
    };
    rq.onsuccess = ()=>{ _db = rq.result; res(_db); };
    rq.onerror   = ()=>rej(rq.error);
  });
}

function tx(store, mode='readonly'){
  return open().then(db=>db.transaction(store,mode).objectStore(store));
}
function wrap(rq){
  return new Promise((res,rej)=>{ rq.onsuccess=()=>res(rq.result); rq.onerror=()=>rej(rq.error); });
}

export const DB = {
  async put(store, val){ const s = await tx(store,'readwrite'); return wrap(s.put(val)); },
  async get(store, key){ const s = await tx(store); return wrap(s.get(key)); },
  async del(store, key){ const s = await tx(store,'readwrite'); return wrap(s.delete(key)); },
  async all(store){ const s = await tx(store); return wrap(s.getAll()); },
  async byIndex(store, idx, val){ const s = await tx(store); return wrap(s.index(idx).getAll(val)); },
  async count(store){ const s = await tx(store); return wrap(s.count()); },
  async clear(store){ const s = await tx(store,'readwrite'); return wrap(s.clear()); },
};

/* ---------- settings helpers ---------- */
const _cache = new Map();
export async function setting(k, dflt=null){
  if(_cache.has(k)) return _cache.get(k);
  const row = await DB.get('settings',k);
  const v = row ? row.v : dflt;
  _cache.set(k,v);
  return v;
}
export async function saveSetting(k,v){ _cache.set(k,v); return DB.put('settings',{k,v}); }

/* ---------- dates ---------- */
export const today = ()=>ymd(new Date());
export function ymd(d){
  const z = n=>String(n).padStart(2,'0');
  return `${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}`;
}
export function parseYmd(s){ const [y,m,d]=s.split('-').map(Number); return new Date(y,m-1,d); }
/* Bedtime 23:30 + wake 04:30 is five hours of sleep. The app used to store
   those two strings and never turn them into a number, so readiness saw no
   sleep data at all and scored the night as perfect. */
export function hoursBetweenClock(bed, wake){
  if(!bed || !wake) return null;
  const parse = t => {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(t).trim());
    if(!m) return null;
    const h = Number(m[1]), mi = Number(m[2]);
    if(!(h>=0 && h<24 && mi>=0 && mi<60)) return null;
    return h*60 + mi;
  };
  const b = parse(bed), w = parse(wake);
  if(b==null || w==null) return null;
  let mins = w - b;
  if(mins <= 0) mins += 24*60;          /* went to bed before midnight */
  if(mins > 16*60) return null;          /* not a plausible night's sleep */
  return Math.round((mins/60)*4)/4;      /* quarter-hour resolution */
}

export function addDays(s,n){ const d=parseYmd(s); d.setDate(d.getDate()+n); return ymd(d); }
export function dayName(s){ return parseYmd(s).toLocaleDateString(undefined,{weekday:'long'}); }
export function dayShort(s){ return parseYmd(s).toLocaleDateString(undefined,{weekday:'short'}); }
export function prettyDate(s){
  return parseYmd(s).toLocaleDateString(undefined,{month:'short',day:'numeric'});
}
export function prettyFull(s){
  return parseYmd(s).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});
}
export function daysBetween(a,b){
  return Math.round((parseYmd(b)-parseYmd(a))/86400000);
}
export function weekStart(s){ // Monday-based
  const d = parseYmd(s); const wd = (d.getDay()+6)%7;
  d.setDate(d.getDate()-wd); return ymd(d);
}

/* ---------- ids ---------- */
export const uid = ()=> Date.now().toString(36)+Math.random().toString(36).slice(2,8);

/* ---------- sessions ---------- */
export async function sessionsSorted(){
  const all = await DB.all('sessions');
  return all.sort((a,b)=> a.date===b.date ? (b.created||0)-(a.created||0) : (a.date<b.date?1:-1));
}
export async function sessionsOn(date){
  const all = await DB.byIndex('sessions','date',date);
  return all.sort((a,b)=>(a.created||0)-(b.created||0));
}
export async function lastSessionWith(exId){
  const all = await sessionsSorted();
  for(const s of all){
    const e = (s.exercises||[]).find(x=>x.exId===exId && (x.sets||[]).some(st=>st.done));
    if(e) return {session:s, entry:e};
  }
  return null;
}

/* ---------- photos ---------- */
/* key = `${date}|${phase}|${pose}` for standard shots,
   or `${date}|tt|${angle}` for turntable frames */
export async function photosOn(date){
  const all = await DB.byIndex('photos','date',date);
  return all.sort((a,b)=>(a.created||0)-(b.created||0));
}
export async function photoDates(){
  const all = await DB.all('photos');
  return [...new Set(all.map(p=>p.date))].sort();
}
export async function findPhoto(date,phase,pose){
  const rows = await DB.byIndex('photos','key',`${date}|${phase}|${pose}`);
  return rows[0]||null;
}
export async function turntableOn(date){
  const all = await DB.byIndex('photos','date',date);
  return all.filter(p=>p.phase==='tt').sort((a,b)=>a.angle-b.angle);
}

/* ---------- measurements ---------- */
export async function measurementsSorted(){
  const all = await DB.all('measurements');
  return all.sort((a,b)=> a.date<b.date?-1:1);
}
export async function latestMeasurement(){
  const all = await measurementsSorted();
  return all[all.length-1]||null;
}

/* ---------- daily ---------- */
export async function dailySorted(){
  const all = await DB.all('daily');
  return all.sort((a,b)=> a.date<b.date?-1:1);
}
export async function dailyOn(date){
  return (await DB.get('daily',date)) || {date};
}
export async function patchDaily(date, patch){
  const cur = await dailyOn(date);
  const next = {...cur, ...patch, date};
  await DB.put('daily',next);
  return next;
}
export async function recentDaily(n=14){
  const all = await dailySorted();
  return all.slice(-n);
}

/* ---------- export / import ---------- */
function blobToDataURL(b){
  return new Promise(res=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.readAsDataURL(b); });
}
async function dataURLToBlob(u){ return (await fetch(u)).blob(); }

export async function exportBundle({includePhotos=true}={}){
  const bundle = { app:'forge', version:1, exported:new Date().toISOString() };
  for(const name of ['sessions','measurements','daily','prs','settings']){
    bundle[name] = await DB.all(name);
  }
  bundle.settings = bundle.settings.filter(r=>r.k!=='pin' && r.k!=='passkeyId');
  if(includePhotos){
    const ph = await DB.all('photos');
    bundle.photos = [];
    for(const p of ph){
      bundle.photos.push({...p, blob:undefined, data: await blobToDataURL(p.blob)});
    }
  }
  return bundle;
}

export async function importBundle(bundle){
  if(!bundle || bundle.app!=='forge') throw new Error('Not a Forge backup file');
  for(const name of ['sessions','measurements','daily','prs']){
    for(const row of (bundle[name]||[])) await DB.put(name,row);
  }
  for(const row of (bundle.settings||[])){
    if(row.k==='pin'||row.k==='passkeyId') continue;
    await DB.put('settings',row);
  }
  for(const p of (bundle.photos||[])){
    const blob = await dataURLToBlob(p.data);
    const rec = {...p}; delete rec.data; rec.blob = blob;
    await DB.put('photos',rec);
  }
  _cache.clear();
}

/* ---------- storage estimate ---------- */
export async function storageInfo(){
  if(!navigator.storage?.estimate) return null;
  const {usage=0,quota=0} = await navigator.storage.estimate();
  /* persisted() means the browser has promised not to evict this data to
     reclaim space - it is the difference between "probably kept" and "kept" */
  let persisted = false;
  try{ persisted = await navigator.storage.persisted?.() ?? false; }catch{}
  return {usage, quota, persisted, pct: quota? usage/quota : 0};
}
export async function requestPersistence(){
  if(!navigator.storage?.persist) return false;
  if(await navigator.storage.persisted()) return true;
  return navigator.storage.persist();
}
