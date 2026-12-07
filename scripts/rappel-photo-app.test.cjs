// Rappel photo côté app : activé seul, réglé, indépendant du rappel de séance dans les deux sens.
const assert=require('assert');
const R=require('../reminders.js');
function memory(){const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}}
function browser(){let sub=null;const pm={async getSubscription(){return sub},async subscribe(){sub={endpoint:'https://push.example/abc',toJSON:()=>({keys:{p256dh:'P',auth:'A'}}),async unsubscribe(){sub=null}};return sub}};
 return {nav:{userAgent:'Android',serviceWorker:{ready:Promise.resolve({pushManager:pm})}},win:{Notification:{permission:'default',async requestPermission(){return 'granted'}},PushManager:function(){},matchMedia:()=>({matches:false})}}}
function fakeApi(){const rows=new Map();return {rows,async fn(name,o){if(name.includes('vapid'))return {publicKey:'BGuq_252SEfLOdMt1rWxFUQfGUf0ZFbh8rcom-A0LYYV8olXnFF6Xl2aN6nvy4jOzpXr2BDN7PCJzePUWdRj9U8'};
 if(o.body?.action==='save'){const id=rows.get(o.body.sub.endpoint)?.id||'id-1';rows.set(o.body.sub.endpoint,{id,...o.body.sub});return {id}}
 if(o.body?.action==='remove'){rows.delete(o.body.endpoint);return {ok:true}}return {sent:1}}}}
(async()=>{
 const api=fakeApi(),r=R.create({...browser(),api,storage:memory(),userId:'u1'});
 assert.equal(r.state().photo.day,null);
 // Rappel photo seul : l'appareil s'abonne, le rappel de séance reste coupé.
 let s=await r.photo({day:0});
 assert.equal(s.photo.day,0);assert.equal(s.enabled,false);
 let row=api.rows.get('https://push.example/abc');assert.equal(row.photo_day,0);assert.equal(row.photo_hour,7);assert.equal(row.photo_minute,30);assert.equal(row.enabled,false);
 s=await r.photo({day:6,hour:9,minute:0});row=api.rows.get('https://push.example/abc');assert.deepEqual([row.photo_day,row.photo_hour,row.photo_minute],[6,9,0]);
 // Rappel de séance activé puis coupé : le rappel photo continue.
 await r.enable({});assert.equal(api.rows.get('https://push.example/abc').enabled,true);
 await r.disable();row=api.rows.get('https://push.example/abc');assert(row,'abonnement gardé');assert.equal(row.enabled,false);assert.equal(row.photo_day,6);
 // Rappel de séance actif, rappel photo coupé : la séance continue.
 await r.enable({});s=await r.photo(null);row=api.rows.get('https://push.example/abc');assert.equal(row.photo_day,null);assert.equal(row.enabled,true);
 // Les deux coupés : l'abonnement est retiré.
 await r.photo({day:2});await r.disable();await r.photo(null);
 assert.equal(api.rows.size,0);assert.equal(r.state().photo.day,null);
 console.log('rappel photo (app) : ok');
})().catch(e=>{console.error(e);process.exit(1)});
