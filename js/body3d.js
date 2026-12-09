/* ===== body3d.js — measurement-driven 3D figure =====

   This is an honest parametric model, not a scan. Every ring of the mesh is
   sized from a real tape measurement: a circumference C becomes the two
   half-axes of an ellipse via the standard approximation
       C ~= 2*pi*sqrt((a^2 + b^2)/2),  b = k*a   ->   a = C / (2*pi*sqrt((1+k^2)/2))
   with k the depth-to-width ratio of that body part. So when your chest goes
   up an inch, the chest on the model goes up an inch. Scrub the date slider
   and you are watching your own measurements, not an artist's guess.

   For "what do I actually look like", the turntable of your real photos is
   the better tool — this one is for geometry, highlighting and trend.
*/

const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
let THREE = null;
export async function loadThree(){
  if(!THREE) THREE = await import(THREE_URL);
  return THREE;
}

/* ---------- measurement -> geometry ---------- */
const RATIO = { neck:.90, shoulders:.52, chest:.70, waist:.78, hips:.82, thigh:.92, calf:.90, arm:.95 };

function halfAxes(circ, k){
  const a = circ / (2*Math.PI*Math.sqrt((1+k*k)/2));
  return {w:a, d:a*k};
}

/* fallbacks so the model renders before any tape has come out */
export function defaultsFor(heightIn=68, weightLb=151){
  const s = Math.cbrt(weightLb/150) * (heightIn/68);
  return {
    neck:13.8*s, shoulders:44*s, chest:37*s, waistNavel:30.5*s, hips:35.5*s,
    thighL:21*s, thighR:21*s, calfL:14*s, calfR:14*s,
    armLFlex:12.3*s, armRFlex:12.3*s, armLRelax:11.6*s, armRRelax:11.6*s,
  };
}

export function profileFrom(meas, heightIn=68, weightLb=151){
  const d = defaultsFor(heightIn, weightLb);
  const m = {...d, ...(meas||{})};
  const num = (v,f)=> (v==null || v==='' || isNaN(Number(v))) ? f : Number(v);
  return {
    heightIn,
    neck:      num(m.neck, d.neck),
    shoulders: num(m.shoulders, d.shoulders),
    chest:     num(m.chest, d.chest),
    waist:     num(m.waistNavel ?? m.waist, d.waistNavel),
    waistMin:  num(m.waistNarrow, num(m.waistNavel, d.waistNavel)-1.5),
    hips:      num(m.hips, d.hips),
    thigh:    (num(m.thighL,d.thighL)+num(m.thighR,d.thighR))/2,
    calf:     (num(m.calfL,d.calfL)+num(m.calfR,d.calfR))/2,
    arm:      (num(m.armLFlex ?? m.armLRelax, d.armLFlex)+num(m.armRFlex ?? m.armRRelax, d.armRFlex))/2,
  };
}

/* fraction-of-stature landmarks */
const L = { head:1.0, chin:.868, neck:.855, shoulder:.818, chest:.718, waist:.60,
            waistMin:.645, hips:.528, crotch:.478, thigh:.37, knee:.285,
            calf:.205, ankle:.045, elbow:.628, wrist:.478 };

/* ---------- lofted tube from rings ---------- */
function loft(T, rings, radial=28, zone=null){
  const pos=[], nor=[], col=[], idx=[], zones=[];
  const rows = rings.length;
  for(let r=0;r<rows;r++){
    const ring = rings[r];
    for(let i=0;i<=radial;i++){
      const t = i/radial * Math.PI*2;
      const ct = Math.cos(t), st = Math.sin(t);
      const x = ring.w*ct + (ring.ox||0);
      const z = ring.d*st;
      pos.push(x, ring.y, z);
      const n = new T.Vector3(ct/Math.max(.001,ring.w), 0, st/Math.max(.001,ring.d)).normalize();
      nor.push(n.x, n.y, n.z);
      col.push(1,1,1);
      zones.push(zone ? zone(ring, st) : (ring.zone||'torso'));
    }
  }
  for(let r=0;r<rows-1;r++){
    for(let i=0;i<radial;i++){
      const a = r*(radial+1)+i, b = a+1, c = a+radial+1, d = c+1;
      idx.push(a,c,b, b,c,d);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos,3));
  g.setAttribute('normal',   new T.Float32BufferAttribute(nor,3));
  g.setAttribute('color',    new T.Float32BufferAttribute(col,3));
  g.setIndex(idx);
  g.userData.zones = zones;
  g.computeVertexNormals();
  return g;
}

/* which muscle group does a torso vertex belong to? */
function torsoZone(H){
  return (ring, st) => {
    const f = ring.y / H;              // height fraction
    const front = st < 0;              // -z is front
    if(f > L.shoulder-0.02) return 'traps';
    if(front){
      if(f > L.chest-0.055) return 'chest';
      if(f > L.hips)        return 'abs';
      return 'glutes';
    }
    if(f > L.chest-0.09) return 'back';
    if(f > L.hips+0.01)  return 'back';
    return 'glutes';
  };
}

/* give a primitive geometry the same colour attribute + zone list a loft has,
   otherwise vertexColors renders it black */
function paintable(T, geo, zone){
  const n = geo.attributes.position.count;
  geo.setAttribute('color', new T.Float32BufferAttribute(new Array(n*3).fill(1), 3));
  geo.userData.zones = new Array(n).fill(zone);
  return geo;
}

export function buildFigure(T, p){
  const H = p.heightIn;
  const grp = new T.Group();
  const mat = ()=> new T.MeshStandardMaterial({
    vertexColors:true, color:0xffffff, roughness:.62, metalness:.04, flatShading:false,
  });

  const A = (c,k)=>halfAxes(c,k);
  const neck = A(p.neck, RATIO.neck), sh = A(p.shoulders, RATIO.shoulders);
  const ch   = A(p.chest, RATIO.chest), wm = A(p.waistMin, RATIO.waist);
  const wa   = A(p.waist, RATIO.waist), hp = A(p.hips, RATIO.hips);

  /* torso */
  const torsoRings = [
    {y:H*L.neck,     w:neck.w*0.98, d:neck.d*0.98},
    {y:H*L.shoulder, w:sh.w,        d:sh.d*1.12},
    {y:H*(L.shoulder-.045), w:sh.w*0.94, d:sh.d*1.16},
    {y:H*L.chest,    w:ch.w,        d:ch.d},
    {y:H*L.waistMin, w:wm.w,        d:wm.d},
    {y:H*L.waist,    w:wa.w,        d:wa.d},
    {y:H*(L.waist-.035), w:wa.w*1.01, d:wa.d*1.01},
    {y:H*L.hips,     w:hp.w,        d:hp.d},
    {y:H*L.crotch,   w:hp.w*0.9,    d:hp.d*0.86},
  ];
  const torso = new T.Mesh(loft(T, torsoRings, 32, torsoZone(H)), mat());
  torso.name = 'torso';
  grp.add(torso);

  /* head + neck cap */
  const headR = H*0.0735;
  const head = new T.Mesh(paintable(T, new T.SphereGeometry(headR, 28, 20), 'neck'), mat());
  head.position.y = H*L.chin + headR*0.82;
  head.scale.set(.92,1.06,.98);
  head.name='head';
  grp.add(head);

  /* arms — mirrored */
  for(const s of [-1,1]){
    const up = A(p.arm, RATIO.arm);
    const fo = A(p.arm*0.84, RATIO.arm);
    const wr = A(p.arm*0.62, RATIO.arm);
    const sx = s*(sh.w*0.92);
    const rings = [
      {y:H*(L.shoulder+.012), w:up.w*0.42, d:up.d*0.44, ox:sx*0.90, zone:'shoulders'},
      {y:H*(L.shoulder-.006), w:up.w*0.86, d:up.d*0.90, ox:sx*0.95, zone:'shoulders'},
      {y:H*(L.shoulder-.034), w:up.w*1.02, d:up.d*1.04, ox:sx*0.99, zone:'shoulders'},
      {y:H*(L.shoulder-.085), w:up.w,      d:up.d,      ox:sx*1.06, zone:'arms'},
      {y:H*L.elbow,           w:fo.w*1.02, d:fo.d*1.02, ox:sx*1.08, zone:'arms'},
      {y:H*((L.elbow+L.wrist)/2), w:fo.w*0.95, d:fo.d*0.95, ox:sx*1.1, zone:'arms'},
      {y:H*L.wrist,           w:wr.w,      d:wr.d,      ox:sx*1.1, zone:'arms'},
    ];
    const arm = new T.Mesh(loft(T, rings, 20), mat());
    arm.name = s<0 ? 'arm_l' : 'arm_r';
    grp.add(arm);
  }

  /* legs — mirrored */
  for(const s of [-1,1]){
    const th = A(p.thigh, RATIO.thigh);
    const kn = A(p.thigh*0.64, RATIO.thigh);
    const cf = A(p.calf, RATIO.calf);
    const an = A(p.calf*0.62, RATIO.calf);
    const sx = s*(hp.w*0.46);
    const rings = [
      {y:H*L.crotch,  w:th.w*1.04, d:th.d*1.04, ox:sx, zone:'glutes'},
      {y:H*(L.crotch-.04), w:th.w, d:th.d, ox:sx, zone:'legs'},
      {y:H*L.thigh,   w:th.w*0.93, d:th.d*0.93, ox:sx, zone:'legs'},
      {y:H*L.knee,    w:kn.w,      d:kn.d,      ox:sx, zone:'legs'},
      {y:H*L.calf,    w:cf.w,      d:cf.d,      ox:sx, zone:'legs'},
      {y:H*(L.calf-.07), w:cf.w*0.82, d:cf.d*0.82, ox:sx, zone:'legs'},
      {y:H*L.ankle,   w:an.w,      d:an.d,      ox:sx, zone:'legs'},
    ];
    const leg = new T.Mesh(loft(T, rings, 20), mat());
    leg.name = s<0 ? 'leg_l' : 'leg_r';
    grp.add(leg);

    const foot = new T.Mesh(paintable(T, new T.BoxGeometry(an.w*2.1, H*0.028, H*0.075), 'legs'), mat());
    foot.position.set(sx, H*0.016, -H*0.016);
    grp.add(foot);
  }

  grp.position.y = -H*0.5;
  return grp;
}

/* ---------- colouring by trained volume ---------- */
const GROUP_RGB = {
  base:[0.40,0.43,0.50],
  hot: [0.776,1.0,0.239],
  warm:[0.42,0.55,0.18],
  sore:[1.0,0.42,0.33],
};
function lerp3(a,b,t){ return [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t]; }

export function tintFigure(grp, byGroup, mode='volume'){
  const max = Math.max(1, ...Object.values(byGroup||{}));
  grp.traverse(o=>{
    if(!o.isMesh) return;
    const g = o.geometry, zones = g.userData.zones;
    const col = g.attributes.color;
    if(!zones || !col) return;
    for(let i=0;i<col.count;i++){
      const z = zones[i] || 'torso';
      const v = (byGroup||{})[z] || 0;
      const t = Math.min(1, v/max);
      const target = mode==='soreness' ? GROUP_RGB.sore : GROUP_RGB.hot;
      const c = v>0 ? lerp3(GROUP_RGB.base, target, 0.25+0.75*t) : GROUP_RGB.base;
      col.setXYZ(i, c[0], c[1], c[2]);
    }
    col.needsUpdate = true;
  });
}

/* ---------- viewer ---------- */
export class BodyViewer{
  constructor(canvas){
    this.canvas = canvas;
    this.yaw = 0.35; this.pitch = 0.02; this.dist = 1.9;
    this.figure = null; this.ghost = null;
    this._drag = null;
    this.onPick = null;
  }

  async init(){
    const T = await loadThree(); this.T = T;
    const c = this.canvas;
    this.renderer = new T.WebGLRenderer({canvas:c, antialias:true, alpha:false});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.scene = new T.Scene();
    this.scene.background = new T.Color(0x0d0f13);
    this.camera = new T.PerspectiveCamera(32, 1, 0.1, 2000);

    const key  = new T.DirectionalLight(0xffffff, 1.15); key.position.set(-0.6,0.9,1.2);
    const rim  = new T.DirectionalLight(0x9fd4ff, 0.55); rim.position.set(1.1,0.3,-0.9);
    const fill = new T.DirectionalLight(0xffffff, 0.3); fill.position.set(0.4,-0.6,0.8);
    this.scene.add(key, rim, fill, new T.AmbientLight(0xffffff, 0.3));

    const floor = new T.Mesh(
      new T.CircleGeometry(60, 48),
      new T.MeshBasicMaterial({color:0x14171d})
    );
    floor.rotation.x = -Math.PI/2; floor.position.y = -34.2;
    this.scene.add(floor);

    this.root = new T.Group(); this.scene.add(this.root);
    this.ray = new T.Raycaster();
    this._bind();
    this.resize();
    this._loop();
    return this;
  }

  _bind(){
    const c = this.canvas;
    const pt = e => e.touches ? e.touches[0] : e;
    const down = e=>{
      const p = pt(e);
      this._drag = {x:p.clientX, y:p.clientY, yaw:this.yaw, pitch:this.pitch, moved:0};
    };
    const move = e=>{
      if(!this._drag) return;
      const p = pt(e);
      const dx = p.clientX - this._drag.x, dy = p.clientY - this._drag.y;
      this._drag.moved = Math.max(this._drag.moved, Math.abs(dx)+Math.abs(dy));
      this.yaw   = this._drag.yaw   + dx*0.0095;
      this.pitch = Math.max(-0.5, Math.min(0.5, this._drag.pitch + dy*0.004));
      e.preventDefault();
    };
    const up = e=>{
      if(this._drag && this._drag.moved < 6) this._pick(pt(e.changedTouches?{touches:e.changedTouches}:e) || pt(e));
      this._drag = null;
    };
    c.addEventListener('pointerdown', down);
    c.addEventListener('pointermove', move, {passive:false});
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', ()=>this._drag=null);
    c.addEventListener('wheel', e=>{
      this.dist = Math.max(1.15, Math.min(3.4, this.dist + e.deltaY*0.0016));
      e.preventDefault();
    }, {passive:false});
    addEventListener('resize', ()=>this.resize());
  }

  _pick(p){
    if(!this.figure || !this.onPick || !p) return;
    const r = this.canvas.getBoundingClientRect();
    const nx = ((p.clientX-r.left)/r.width)*2-1;
    const ny = -((p.clientY-r.top)/r.height)*2+1;
    this.ray.setFromCamera(new this.T.Vector2(nx,ny), this.camera);
    const hits = this.ray.intersectObjects([this.figure], true);
    if(!hits.length) return;
    const h = hits[0];
    const zones = h.object.geometry.userData.zones;
    let zone = h.object.name;
    if(zones && h.face) zone = zones[h.face.a] || zone;
    this.onPick(zone, h);
  }

  setFigure(profile, {ghostProfile=null}={}){
    const T = this.T;
    if(this.figure){ this.root.remove(this.figure); disposeTree(this.figure); }
    if(this.ghost){ this.root.remove(this.ghost); disposeTree(this.ghost); this.ghost=null; }
    this.figure = buildFigure(T, profile);
    this.root.add(this.figure);
    if(ghostProfile){
      this.ghost = buildFigure(T, ghostProfile);
      this.ghost.traverse(o=>{ if(o.isMesh){
        o.material = new T.MeshBasicMaterial({color:0x5ce1e6, wireframe:true, transparent:true, opacity:.22});
      }});
      this.root.add(this.ghost);
    }
    this.profile = profile;
    return this.figure;
  }

  tint(byGroup, mode){ if(this.figure) tintFigure(this.figure, byGroup, mode); }

  resize(){
    const c = this.canvas;
    const w = c.clientWidth || 320, h = c.clientHeight || 427;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w/h;
    this.camera.updateProjectionMatrix();
  }

  _loop(){
    const tick = ()=>{
      this._raf = requestAnimationFrame(tick);
      if(!this.renderer) return;
      const H = (this.profile?.heightIn || 68);
      const d = H*this.dist;
      this.camera.position.set(
        Math.sin(this.yaw)*d*Math.cos(this.pitch),
        this.pitch*d*0.8,
        Math.cos(this.yaw)*d*Math.cos(this.pitch)
      );
      this.camera.lookAt(0, 0, 0);
      this.renderer.render(this.scene, this.camera);
    };
    tick();
  }

  setYaw(v){ this.yaw = v; }
  destroy(){
    cancelAnimationFrame(this._raf);
    if(this.figure) disposeTree(this.figure);
    this.renderer?.dispose();
    this.renderer = null;
  }
}

function disposeTree(o){
  o.traverse(n=>{
    if(n.geometry) n.geometry.dispose();
    if(n.material) (Array.isArray(n.material)?n.material:[n.material]).forEach(m=>m.dispose());
  });
}
