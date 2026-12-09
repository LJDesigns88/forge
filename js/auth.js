/* ===== auth.js — app lock =====
   PIN is always available (PBKDF2-SHA256, 150k iterations, random salt —
   the PIN itself is never stored). Face ID rides on WebAuthn's platform
   authenticator, which is the only way a web app can reach it; it is
   opt-in and the PIN always remains as the fallback. */

import {setting, saveSetting} from './store.js';

const enc = new TextEncoder();
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = s => Uint8Array.from(atob(s), c=>c.charCodeAt(0));

async function derive(pin, saltB64){
  const salt = unb64(saltB64);
  const key = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    {name:'PBKDF2', salt, iterations:150000, hash:'SHA-256'}, key, 256);
  return b64(bits);
}

export async function hasPin(){ return !!(await setting('pin')); }

export async function setPin(pin){
  const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
  const hash = await derive(pin, salt);
  await saveSetting('pin', {salt, hash});
}

export async function checkPin(pin){
  const rec = await setting('pin');
  if(!rec) return false;
  const hash = await derive(pin, rec.salt);
  // constant-time-ish compare
  if(hash.length !== rec.hash.length) return false;
  let diff = 0;
  for(let i=0;i<hash.length;i++) diff |= hash.charCodeAt(i) ^ rec.hash.charCodeAt(i);
  return diff === 0;
}

export async function clearPin(){ await saveSetting('pin', null); }

/* ---------- Face ID / Touch ID via WebAuthn ---------- */
export function bioSupported(){
  return !!(window.PublicKeyCredential && navigator.credentials?.create && window.isSecureContext);
}

export async function bioAvailable(){
  if(!bioSupported()) return false;
  try{
    if(PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable)
      return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  }catch(_){}
  return false;
}

export async function bioEnrolled(){ return !!(await setting('passkeyId')); }

export async function bioEnroll(){
  if(!await bioAvailable()) throw new Error('This device has no Face ID / Touch ID available to the browser.');
  const challenge = crypto.getRandomValues(new Uint8Array(32));
  const userId = crypto.getRandomValues(new Uint8Array(16));
  const cred = await navigator.credentials.create({publicKey:{
    challenge,
    rp:{name:'Forge'},
    user:{id:userId, name:'forge-local', displayName:'Forge'},
    pubKeyCredParams:[{type:'public-key', alg:-7},{type:'public-key', alg:-257}],
    authenticatorSelection:{
      authenticatorAttachment:'platform',
      userVerification:'required',
      residentKey:'preferred',
    },
    timeout:60000,
    attestation:'none',
  }});
  if(!cred) throw new Error('Enrollment cancelled.');
  await saveSetting('passkeyId', b64(cred.rawId));
  return true;
}

export async function bioUnlock(){
  const id = await setting('passkeyId');
  if(!id) return false;
  const challenge = crypto.getRandomValues(new Uint8Array(32));
  try{
    const asr = await navigator.credentials.get({publicKey:{
      challenge,
      allowCredentials:[{type:'public-key', id:unb64(id)}],
      userVerification:'required',
      timeout:60000,
    }});
    return !!asr;
  }catch(e){ return false; }
}

export async function bioDisable(){ await saveSetting('passkeyId', null); }

/* ---------- session gate ---------- */
const KEY = 'forge.unlocked';
const GRACE_MS = 3*60*1000;   // re-lock after 3 min in the background

export function markUnlocked(){ try{ sessionStorage.setItem(KEY, String(Date.now())); }catch(_){} }
export function isUnlocked(){
  try{
    const t = Number(sessionStorage.getItem(KEY)||0);
    return t>0 && (Date.now()-t) < GRACE_MS;
  }catch(_){ return false; }
}
export function touchUnlocked(){ if(isUnlocked()) markUnlocked(); }
export function lockNow(){ try{ sessionStorage.removeItem(KEY); }catch(_){} }
