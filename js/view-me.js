/* ===== view-me.js — setup, equipment, food, habits, lock, backup ===== */
import * as S from './store.js';
import * as Auth from './auth.js';
import {EQUIP, HOME_DEFAULT, loadablePlates, EXERCISES, byId} from './exercises.js';
import {nutritionTargets} from './program.js';
import {barSeries, trendLine, numbersTable} from './charts.js';

const esc = s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* the baseline tests worth having a number for */
const TESTS = ['bb_bench','bb_incline','back_squat','front_squat','deadlift','rdl','clean',
               'pullup','ohp','bb_curl','vert_test','dash10'];

export async function renderMe(opts={}){
  const app = await import('./app.js');
  const {state,$,sheet,closeSheet,toast,refresh} = app;
  const p = state.profile, inv = state.inv;
  const nut = nutritionTargets({weight:p.weightLb, heightIn:p.heightIn, age:p.age});
  const store = await S.storageInfo();
  const bio = await Auth.bioAvailable();
  const enrolled = await Auth.bioEnrolled();
  const recent = await S.recentDaily(14);
  const prs = await S.DB.all('prs');

  const sleepPts = recent.filter(d=>d.sleepHours!=null).map(d=>({
    x:d.date, short:S.dayShort(d.date)[0], label:S.prettyDate(d.date), y:Number(d.sleepHours),
    flag: d.sleepHours<6?'bad':d.sleepHours<7?'warn':null,
  }));
  const proPts = recent.filter(d=>d.protein!=null).map(d=>({
    x:d.date, short:S.dayShort(d.date)[0], label:S.prettyDate(d.date), y:Number(d.protein),
    flag: d.protein<nut.proteinFloor?'bad':d.protein<nut.protein?'warn':null,
  }));

  const plateMax = Math.max(...loadablePlates(inv)) + (inv.barWeight||45);

  $('#me-body').innerHTML = `
    <div class="card">
      <div class="hd"><h3>You</h3><button class="btn xs" id="me-prof">Edit</button></div>
      <div class="tiles">
        <div class="tile"><div class="k">Height</div><div class="v num">${Math.floor(p.heightIn/12)}'${p.heightIn%12}"</div></div>
        <div class="tile"><div class="k">Weight</div><div class="v num">${p.weightLb}<span class="u">lb</span></div></div>
        <div class="tile"><div class="k">Age</div><div class="v num">${p.age}</div></div>
      </div>
    </div>

    <div class="card">
      <div class="hd"><h3>Sleep — last 2 weeks</h3><span class="tiny faint">target 8–9 h</span></div>
      ${barSeries(sleepPts,{target:8.5,unit:' h',id:'slp'})}
      <p class="tiny faint" style="margin:8px 0 0">You're 15 and training five days a week. Sleep is where
      the muscle actually gets built — it is not the optional input.</p>
    </div>

    <div class="card">
      <div class="hd"><h3>Protein — last 2 weeks</h3><span class="tiny faint">target ${nut.protein} g</span></div>
      ${barSeries(proPts,{target:nut.protein,unit:' g',id:'pro'})}
      <details style="margin-top:10px"><summary class="tiny faint" style="cursor:pointer">Show the numbers</summary>
        ${numbersTable(recent.slice().reverse().map(d=>[S.prettyDate(d.date), d.protein??'—', d.sleepHours??'—']),
          ['Date','Protein g','Sleep h'])}</details>
    </div>

    <div class="card">
      <div class="hd"><h3>Daily targets</h3></div>
      <div class="row between" style="padding:6px 0"><span class="tiny muted">Calories</span>
        <span class="tiny num" style="font-weight:700">${nut.calories}</span></div>
      <div class="row between" style="padding:6px 0"><span class="tiny muted">Protein</span>
        <span class="tiny num" style="font-weight:700">${nut.protein} g</span></div>
      <div class="row between" style="padding:6px 0"><span class="tiny muted">Carbs</span>
        <span class="tiny num" style="font-weight:700">~${nut.carbs} g</span></div>
      <div class="row between" style="padding:6px 0"><span class="tiny muted">Fat</span>
        <span class="tiny num" style="font-weight:700">~${nut.fat} g</span></div>
      <div class="coach" style="margin-top:12px">${esc(nut.note)}</div>
    </div>

    <div class="card">
      <div class="hd"><h3>Home equipment</h3><button class="btn xs" id="me-equip">Edit</button></div>
      <div class="chips">${(inv.have||[]).map(k=>`<span class="chip on soft">${esc(EQUIP[k]||k)}</span>`).join('')}</div>
      <div class="sep"></div>
      <div class="row between" style="padding:4px 0"><span class="tiny muted">Bar</span>
        <span class="tiny num">${inv.barWeight} lb</span></div>
      <div class="row between" style="padding:4px 0"><span class="tiny muted">Curl bar</span>
        <span class="tiny num">${inv.ezbarWeight} lb</span></div>
      <div class="row between" style="padding:4px 0"><span class="tiny muted">Dumbbells</span>
        <span class="tiny num">${(inv.dbs||[]).join(', ')} lb</span></div>
      <div class="row between" style="padding:4px 0"><span class="tiny muted">Plates</span>
        <span class="tiny num">${Object.entries(inv.plates||{}).sort((a,b)=>Number(b[0])-Number(a[0])).map(([w,n])=>`${n}×${w}`).join(', ')}</span></div>
      <div class="row between" style="padding:4px 0"><span class="tiny muted">Heaviest barbell load</span>
        <span class="tiny num" style="font-weight:700;color:var(--accent)">${plateMax} lb</span></div>
      <p class="tiny faint" style="margin:10px 0 0">The engine only ever prescribes loads you can actually
      build from these plates. Your dumbbells top out at ${Math.max(...(inv.dbs||[35]))} lb, so DB work
      progresses by reps and the barbell carries the heavy pressing.</p>
    </div>

    <div class="card ${prs.length?'':'hero'}">
      <div class="hd"><h3>Baseline numbers</h3>
        <button class="btn xs ${prs.length?'':'primary'}" id="me-tests">${prs.length?'Update':'Enter'}</button></div>
      ${prs.length ? prs.map(r=>{
        const ex = byId(r.exId); if(!ex) return '';
        return `<div class="row between" style="padding:7px 0;border-bottom:1px solid var(--line-soft)">
          <span class="tiny">${esc(ex.name)}</span>
          <span class="tiny num" style="font-weight:700">${r.weight?`${r.weight}×${r.reps}`:`${r.reps}`}
            ${r.e1rm?`<span class="faint">· e1RM ${r.e1rm}</span>`:''}</span></div>`;
      }).join('') : '<p class="tiny muted" style="margin:0">Every weight the app prescribes is worked back from these. Enter them once and the program calibrates to you instead of to your bodyweight.</p>'}
    </div>

    <div class="card">
      <div class="hd"><h3>Lock</h3></div>
      <div class="list-item"><div class="ic">🔒</div>
        <div class="grow"><div class="nm">PIN</div><div class="mt">Four digits, hashed — never stored as typed</div></div>
        <button class="btn xs" id="me-pin">Change</button></div>
      <div class="list-item"><div class="ic">👤</div>
        <div class="grow"><div class="nm">Face ID</div>
          <div class="mt">${bio ? (enrolled?'On':'Available on this device') : 'Not available in this browser'}</div></div>
        ${bio?`<button class="btn xs" id="me-bio">${enrolled?'Turn off':'Turn on'}</button>`:''}</div>
    </div>

    <div class="card">
      <div class="hd"><h3>Your data</h3></div>
      <p class="tiny muted" style="margin:0 0 12px">Everything — photos included — lives in this app's
      storage on this device. Nothing is uploaded, nothing syncs, and your photos never go in the camera
      roll, so they can't show up in Photos or iCloud by accident.</p>
      ${store?`<div class="row between" style="margin-bottom:6px">
          <span class="tiny faint">Used</span>
          <span class="tiny num">${(store.usage/1048576).toFixed(0)} MB of ${(store.quota/1073741824).toFixed(1)} GB</span></div>
        <div class="row between" style="margin-bottom:6px">
          <span class="tiny faint">Protected</span>
          <span class="tiny" style="font-weight:700;color:${store.persisted?'var(--good)':'var(--warn)'}">
            ${store.persisted?'Yes — the phone will not clear it':'Add to Home Screen to lock it in'}</span></div>
        <div class="bar"><i style="width:${Math.max(1,store.pct*100).toFixed(1)}%"></i></div>`:''}
      <div class="row" style="gap:8px;margin-top:14px">
        <button class="btn sm grow" id="me-copy">Copy my data</button>
        <button class="btn sm grow ghost" id="me-paste">Paste data in</button>
      </div>
      <p class="tiny faint" style="margin:10px 0 0">Moving to a new link or a new phone? <strong>Copy my data</strong>
      puts everything except photos on the clipboard. Open the other one, tap <strong>Paste data in</strong>, done.</p>
      <div class="row" style="gap:8px;margin-top:12px">
        <button class="btn sm grow ghost" id="me-export">Export file</button>
        <button class="btn sm grow ghost" id="me-import">Restore file</button>
      </div>
      <p class="tiny faint" style="margin:10px 0 0">The file version includes your photos. It is one .json you
      save wherever you want — the only copy that ever leaves this device is the one you make yourself.</p>
    </div>

    <div class="card">
      <div class="eyebrow">Your week, as the app has it</div>
      <div class="coach">
        <strong>Mon</strong> school lower · arms and delts at home<br>
        <strong>Tue</strong> school upper · abs and rear delts<br>
        <strong>Wed</strong> no class — home upper A, chest and back, your biggest window<br>
        <strong>Thu</strong> school lower + agility, 100 min · abs only at home<br>
        <strong>Fri</strong> school upper · arms and shoulders<br>
        <strong>Sat</strong> home upper B, shoulders and back<br>
        <strong>Sun</strong> ride, glutes and hams, or catch up<br><br>
        School covers lower body twice, so home work stays upper and abs — which is your priority list
        anyway. Tell me if the schedule changes and I'll rebuild it.
      </div>
    </div>`;

  /* ---- wiring ---- */
  $('#me-prof').onclick = ()=>{
    sheet(`<div class="sheet-hd"><h2>You</h2><button class="btn xs ghost" id="pf-x">Close</button></div>
      <div class="grid2">
        <div class="field"><label>Height (inches)</label>
          <input class="inp num" id="pf-h" type="number" value="${p.heightIn}" inputmode="numeric"></div>
        <div class="field"><label>Weight (lb)</label>
          <input class="inp num" id="pf-w" type="number" step="0.1" value="${p.weightLb}" inputmode="decimal"></div>
        <div class="field"><label>Age</label>
          <input class="inp num" id="pf-a" type="number" value="${p.age}" inputmode="numeric"></div>
      </div>
      <button class="btn primary block" id="pf-s">Save</button>`);
    document.getElementById('pf-x').onclick = closeSheet;
    document.getElementById('pf-s').onclick = async ()=>{
      await app.saveProfile({
        heightIn:Number(document.getElementById('pf-h').value)||68,
        weightLb:Number(document.getElementById('pf-w').value)||151,
        age:Number(document.getElementById('pf-a').value)||15,
      });
      closeSheet(); toast('Saved'); refresh();
    };
  };

  $('#me-equip').onclick = ()=>{
    sheet(`<div class="sheet-hd"><h2>Equipment</h2><button class="btn xs ghost" id="eq-x">Close</button></div>
      <label class="tiny faint">What you've got at home</label>
      <div class="chips" style="margin:7px 0 16px">${Object.entries(EQUIP)
        .filter(([k])=>!['rack','platform','cable','machine','box','field'].includes(k))
        .map(([k,v])=>`<button class="chip ${(inv.have||[]).includes(k)?'on':''}" data-eq="${k}">${v}</button>`).join('')}</div>
      <div class="grid2">
        <div class="field"><label>Straight bar (lb)</label>
          <input class="inp num" id="eq-bar" type="number" value="${inv.barWeight}" inputmode="numeric"></div>
        <div class="field"><label>Curl bar (lb)</label>
          <input class="inp num" id="eq-ez" type="number" value="${inv.ezbarWeight}" inputmode="numeric"></div>
      </div>
      <div class="field"><label>Dumbbells — each one, comma separated</label>
        <input class="inp" id="eq-db" value="${(inv.dbs||[]).join(', ')}" placeholder="25, 25, 35"></div>
      <label class="tiny faint">How many of each plate</label>
      <div class="grid3" style="margin:7px 0 14px">${[25,15,10,6,5,2.5].map(w=>`
        <div class="field" style="margin:0"><label>${w} lb</label>
          <input class="inp num" data-pl="${w}" type="number" value="${(inv.plates||{})[w]??0}" inputmode="numeric"></div>`).join('')}</div>
      <p class="tiny faint">Plate counts matter: the engine only prescribes weights you can actually load.
      Photograph your setup if you want a record of it — but the toggles above are what the program reads,
      and nothing in the app analyses a photo of your gear.</p>
      <button class="btn primary block" id="eq-s" style="margin-top:12px">Save</button>`);
    const have = new Set(inv.have||[]);
    document.querySelectorAll('[data-eq]').forEach(b=>b.onclick=()=>{
      const k=b.dataset.eq;
      have.has(k)?have.delete(k):have.add(k);
      b.classList.toggle('on', have.has(k));
    });
    document.getElementById('eq-x').onclick = closeSheet;
    document.getElementById('eq-s').onclick = async ()=>{
      const plates = {};
      document.querySelectorAll('[data-pl]').forEach(i=>{
        const n = Number(i.value)||0; if(n>0) plates[i.dataset.pl]=n;
      });
      await app.saveInv({
        have:[...have],
        barWeight:Number(document.getElementById('eq-bar').value)||45,
        ezbarWeight:Number(document.getElementById('eq-ez').value)||15,
        dbs:document.getElementById('eq-db').value.split(',').map(s=>Number(s.trim())).filter(Boolean),
        plates,
      });
      closeSheet(); toast('Equipment saved'); refresh();
    };
  };

  if(opts.baselines) setTimeout(()=>document.getElementById('me-tests')?.click(), 180);
  $('#me-tests').onclick = ()=>{
    sheet(`<div class="sheet-hd"><h2>Baseline numbers</h2><button class="btn xs ghost" id="ts-x">Close</button></div>
      <p class="tiny faint" style="margin-top:0">Best set you can hit today. Weight × reps — or just reps for
      pull-ups, inches for the vertical, seconds for the 10-yard.</p>
      ${TESTS.map(id=>{
        const ex = byId(id); if(!ex) return '';
        const cur = prs.find(r=>r.exId===id);
        return `<div class="field"><label>${esc(ex.name)}</label>
          <div class="row" style="gap:7px">
            <input class="inp num grow" data-tw="${id}" type="number" step="0.1" inputmode="decimal"
              placeholder="${ex.load==='weight'?'lb':ex.load==='time'?'sec':ex.load==='dist'?'in':'—'}"
              value="${cur?.weight??''}">
            <input class="inp num grow" data-tr="${id}" type="number" inputmode="numeric"
              placeholder="reps" value="${cur?.reps??''}">
          </div></div>`;
      }).join('')}
      <button class="btn primary block" id="ts-s">Save</button>`);
    document.getElementById('ts-x').onclick = closeSheet;
    document.getElementById('ts-s').onclick = async ()=>{
      const {e1rm} = await import('./exercises.js');
      for(const id of TESTS){
        const w = document.querySelector(`[data-tw="${id}"]`).value;
        const r = document.querySelector(`[data-tr="${id}"]`).value;
        if(w==='' && r==='') continue;
        await S.DB.put('prs',{exId:id, weight:Number(w)||0, reps:Number(r)||0,
          e1rm:e1rm(Number(w)||0, Number(r)||0), date:S.today()});
      }
      await app.loadBaselines();
    closeSheet(); toast('Calibrated'); refresh();
    };
  };

  $('#me-pin').onclick = ()=>{
    sheet(`<div class="sheet-hd"><h2>Change PIN</h2><button class="btn xs ghost" id="pn-x">Close</button></div>
      <div class="field"><label>Current PIN</label>
        <input class="inp num" id="pn-old" type="password" inputmode="numeric" maxlength="4"></div>
      <div class="field"><label>New PIN</label>
        <input class="inp num" id="pn-new" type="password" inputmode="numeric" maxlength="4"></div>
      <button class="btn primary block" id="pn-s">Change it</button>`);
    document.getElementById('pn-x').onclick = closeSheet;
    document.getElementById('pn-s').onclick = async ()=>{
      const oldP = document.getElementById('pn-old').value;
      const newP = document.getElementById('pn-new').value;
      if(!(await Auth.checkPin(oldP))) return toast('Current PIN is wrong');
      if(newP.length!==4) return toast('New PIN needs four digits');
      await Auth.setPin(newP); closeSheet(); toast('PIN changed');
    };
  };

  $('#me-bio')?.addEventListener('click', async ()=>{
    if(enrolled){ await Auth.bioDisable(); toast('Face ID off'); }
    else{
      try{ await Auth.bioEnroll(); toast('Face ID on'); }
      catch(e){ toast(e.message||'Could not set up Face ID'); }
    }
    refresh();
  });

  /* iOS quietly ignores a download inside a Home Screen app, so the clipboard
     is the reliable way to carry data between two installs. Photos are left
     out - they are the only part big enough to break a paste. */
  $('#me-copy').onclick = async ()=>{
    try{
      const bundle = await S.exportBundle({includePhotos:false});
      const text = JSON.stringify(bundle);
      let ok = false;
      try{ await navigator.clipboard.writeText(text); ok = true; }catch(_){}
      if(ok){
        const kb = Math.max(1, Math.round(text.length/1024));
        toast(`Copied — ${kb} KB. Now open the other one and tap Paste data in.`, 5000);
      }else{
        /* clipboard refused: show it so he can select and copy by hand */
        sheet(`<div class="sheet-hd"><h2>Copy this</h2><button class="btn xs ghost" id="cp-x">Close</button></div>
          <p class="tiny muted" style="margin-top:0">Tap the box, Select All, Copy.</p>
          <textarea class="inp" id="cp-t" rows="8" readonly></textarea>`);
        const ta = document.getElementById('cp-t');
        ta.value = text; ta.focus(); ta.select();
        document.getElementById('cp-x').onclick = closeSheet;
      }
    }catch(e){ toast('Could not copy: ' + (e.message||e)); }
  };

  $('#me-paste').onclick = ()=>{
    sheet(`<div class="sheet-hd"><h2>Paste data in</h2><button class="btn xs ghost" id="pa-x">Close</button></div>
      <p class="tiny muted" style="margin-top:0">On the other one, tap <strong>Copy my data</strong>. Then paste it here.
      Anything already on this device is kept — this adds to it, it does not wipe it.</p>
      <div class="field"><textarea class="inp" id="pa-t" rows="6" placeholder="Paste here"></textarea></div>
      <button class="btn primary block" id="pa-go">Bring it in</button>`);
    document.getElementById('pa-x').onclick = closeSheet;
    document.getElementById('pa-go').onclick = async ()=>{
      const raw = document.getElementById('pa-t').value.trim();
      if(!raw) return toast('Nothing pasted');
      try{
        const bundle = JSON.parse(raw);
        await S.importBundle(bundle);
        const n = (bundle.sessions||[]).length;
        closeSheet();
        toast(`Brought in ${n} session${n===1?'':'s'}`, 4000);
        await app.loadState(); await app.loadBaselines(); refresh();
      }catch(e){ toast(e.message?.slice(0,60) || 'That did not look like Forge data'); }
    };
  };

  $('#me-export').onclick = async ()=>{
    toast('Packing it up…', 4000);
    const bundle = await S.exportBundle({includePhotos:true});
    const blob = new Blob([JSON.stringify(bundle)], {type:'application/json'});
    const name = `forge-backup-${S.today()}.json`;
    if(navigator.share && navigator.canShare?.({files:[new File([blob],name,{type:'application/json'})]})){
      try{
        await navigator.share({files:[new File([blob],name,{type:'application/json'})], title:'Forge backup'});
        return toast('Backup shared');
      }catch(_){}
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href), 4000);
    toast('Backup saved');
  };

  $('#me-import').onclick = ()=>{
    const i = document.createElement('input');
    i.type='file'; i.accept='application/json';
    i.onchange = async ()=>{
      const f = i.files[0]; if(!f) return;
      try{
        toast('Restoring…', 4000);
        await S.importBundle(JSON.parse(await f.text()));
        toast('Restored'); await app.loadState(); refresh();
      }catch(e){ toast(e.message||'That file did not load'); }
    };
    i.click();
  };
}
