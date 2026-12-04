import {getClient,profile,cabinet} from './auth.js';
try {const c=await getClient(); const {data:{session}}=await c.auth.getSession(); if(session){const p=await profile(); if(p){const a=document.getElementById('historiumAccount');a.textContent='Кабінет';a.href=cabinet(p).href;}}} catch {}
