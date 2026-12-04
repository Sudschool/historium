import {SUPABASE_URL, SUPABASE_KEY, REGISTRATION_ENABLED} from './supabase-config.js';
let client;
export async function getClient(){
 if (!SUPABASE_KEY.startsWith('sb_publishable_') || SUPABASE_KEY.includes('REPLACE_ME') || SUPABASE_URL.includes('YOUR-PROJECT')) throw new Error('Configuration missing');
 if (!client) { const {createClient}=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm'); client=createClient(SUPABASE_URL,SUPABASE_KEY); }
 return client;
}
export async function profile(){
 const c=await getClient(); const {data:{user},error}=await c.auth.getUser(); if(error||!user) return null;
 const created=await c.rpc('historium_create_profile'); if(created.error) throw created.error;
 const r=await c.from('profiles').select('id,nickname,role,teacher_requested').eq('id',user.id).single(); if(r.error) throw r.error; return r.data;
}
export function cabinet(p){ if(!['student','teacher','admin'].includes(p.role)) throw new Error('Invalid role'); return new URL('../cabinet/'+p.role+'.html',import.meta.url); }
export async function submitAuth(form,status){
 const f=new FormData(form), registering=form.closest('[data-auth-panel]').dataset.authPanel==='register';
 if(registering&&!REGISTRATION_ENABLED){status.textContent='Самостійна реєстрація тимчасово вимкнена. Зверніться до адміністратора.';return;}
 const c=await getClient(); const email=String(f.get('email')).trim(), password=String(f.get('password'));
 if(registering){const r=await c.auth.signUp({email,password,options:{emailRedirectTo:new URL('../auth/callback.html',import.meta.url).href,data:{nickname:String(f.get('name')).trim(),teacher_requested:f.get('position')==='teacher'}}}); if(r.error){status.textContent='Реєстрація не вдалася.';return;} if(!r.data.session){status.textContent='Перевірте пошту для підтвердження адреси.';return;} await finishRegistration();}
 else {const r=await c.auth.signInWithPassword({email,password}); if(r.error){status.textContent='Не вдалося увійти. Перевірте пошту та пароль.';return;}}
 const p=await profile(); if(!p) throw new Error('No profile');
 if(p.role==='student'&&f.get('position')==='teacher'){const r=await c.from('profiles').update({teacher_requested:true}).eq('id',p.id);if(r.error) throw r.error;}
 location.assign(cabinet(p));
}
export async function finishRegistration(){const c=await getClient(); const p=await profile(); if(!p) throw new Error('No session'); const {data:{user}}=await c.auth.getUser(); const m=user.user_metadata||{}; if(p.nickname==='Користувач'&&typeof m.nickname==='string'&&m.nickname.trim()){const r=await c.from('profiles').update({nickname:m.nickname.trim().slice(0,80),teacher_requested:m.teacher_requested===true}).eq('id',p.id);if(r.error) throw r.error;} return profile();}
