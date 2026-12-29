/* 余白: password-based authenticated encryption; no password is sent to the server. */
(() => {
  'use strict';
  const ITERATIONS = 310000;
  const enc = new TextEncoder(), dec = new TextDecoder('utf-8', {fatal:true});
  const b64 = bytes => {
    let s=''; for (let i=0;i<bytes.length;i++) s+=String.fromCharCode(bytes[i]);
    return btoa(s);
  };
  const bytes = base64 => {
    if (typeof base64 !== 'string' || !/^[A-Za-z0-9+/]*={0,2}$/.test(base64) || base64.length > 2000000) throw new Error('暗号化データが不正です');
    const s=atob(base64);return Uint8Array.from(s, c=>c.charCodeAt(0));
  };
  async function key(password,salt,iterations) {
    if (!crypto?.subtle) throw new Error('このブラウザでは安全な暗号化に対応していません');
    if (typeof password!=='string' || !password) throw new Error('パスワードが必要です');
    const material=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  }
  async function encryptNote(value,password) {
    if (typeof value!=='string') throw new Error('暗号化する文章が不正です');
    const salt=crypto.getRandomValues(new Uint8Array(16));
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const derived=await key(password,salt,ITERATIONS);
    const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},derived,enc.encode(value));
    return {mode:'protected',scheme:'AES-256-GCM',kdf:'PBKDF2-SHA256',iterations:ITERATIONS,salt:b64(salt),iv:b64(iv),ciphertext:b64(new Uint8Array(cipher))};
  }
  async function decryptNote(access,password) {
    if (!access||access.mode!=='protected'||access.scheme!=='AES-256-GCM'||access.kdf!=='PBKDF2-SHA256'||!Number.isSafeInteger(access.iterations)||access.iterations<200000||access.iterations>2000000)throw new Error('対応していない暗号形式です');
    const salt=bytes(access.salt),iv=bytes(access.iv),cipher=bytes(access.ciphertext);
    if(salt.length!==16||iv.length!==12||cipher.length<16)throw new Error('暗号化データが不正です');
    const derived=await key(password,salt,access.iterations);
    const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv},derived,cipher);
    return dec.decode(plain);
  }
  window.YohakuLockCrypto=Object.freeze({encryptNote,decryptNote});
})();
