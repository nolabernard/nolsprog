// Programme modifié hors connexion : au rechargement, la version du téléphone n'est jamais remplacée par l'ancienne du serveur.
const assert=require('assert');
for(const [g,f] of [['SteroidCatalogue','exercise-catalogue'],['SteroidMoves','exercise-guide'],['SteroidCycle','v2-cycle'],['SteroidHistory','v2-history'],['SteroidReview','v2-review'],['SteroidReminders','reminders'],['SteroidPlanner','session-planner'],['SteroidWorkout','workout-store'],['SteroidUI','ui-v2']])globalThis[g]=require('../'+f+'.js');
require('../program-engine.js');
const V2=require('../app-v2.js');
function memory(){const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),m}}
// Serveur en mémoire (un seul compte) : upsert par id/clé, lecture par table.
function server(){
 const db={},net={up:true,writes:true};
 const offline=()=>{const e=new Error('réseau');throw e};
 const id=r=>r.id??r.key;
 return {net,db,api:{
  async select(path){if(!net.up)offline();const t=path.split('?')[0];let rows=Object.values(db[t]||{});
   if(t==='cycles')rows=rows.filter(r=>r.status==='active');if(t==='workouts'||t==='workout_set_logs'||t==='cardio_logs')rows=[];
   return rows.map(r=>({...r})).sort((a,b)=>(a.position??0)-(b.position??0))},
  async upsert(t,rows){if(!net.up||!net.writes)offline();db[t]=db[t]||{};for(const r of rows)db[t][id(r)]={...(db[t][id(r)]||{}),...r}},
  async remove(t,k){if(!net.up||!net.writes)offline();delete db[t]?.[k]},async fn(){return {}}}};
}
const U='88888888-8888-4888-8888-888888888888';
const base={legacyPlan:()=>null,answers:()=>({...globalThis.NolsEngine.defaults,daysCount:'3',method:'fullbody'}),firstName:()=>'',now:()=>Date.parse('2026-12-04T10:00:00Z'),render:()=>{},notice:()=>{},confirm:async()=>true};
let n=0;const uuid=()=>'00000000-0000-4000-8000-'+String(++n).padStart(12,'0');
const settle=()=>new Promise(r=>setTimeout(r,30));
(async()=>{
 const S=server(),st=memory();
 const a=V2.create({...base,storage:st,api:S.api,userId:U,uuid});await a.init();await a.flushNow();
 const ses=a.state().cycle.sessions.find(x=>x.exercises.length>1),first=ses.exercises[0].id;
 // Hors connexion : on déplace un exercice et on enregistre.
 S.net.up=false;await a.handle('v2-move-ex',{ce:first,dir:'1'});await a.handle('v2-edit-save');
 const moved=()=>a2=>a2.state().cycle.sessions.find(x=>x.id===ses.id).exercises.findIndex(e=>e.id===first);
 assert.equal(moved()(a),1,'modifié sur le téléphone');
 // 1) Réseau revenu, app rouverte : la modification est envoyée puis relue, jamais perdue.
 S.net.up=true;
 const b=V2.create({...base,storage:st,api:S.api,userId:U,uuid});await b.init();await settle();await b.flushNow();await settle();
 assert.equal(moved()(b),1,'la modification survit au rechargement');
 assert.equal(Object.values(S.db.cycle_exercises).find(e=>e.id===first).position,1,'et elle est sur le serveur');
 // 2) Lecture possible mais envoi impossible : on garde la version du téléphone.
 S.net.up=false;await b.handle('v2-move-ex',{ce:first,dir:'-1'});await b.handle('v2-edit-save');
 S.net.up=true;S.net.writes=false;
 const c=V2.create({...base,storage:st,api:S.api,userId:U,uuid});await c.init();await settle();
 assert.equal(moved()(c),0,'version du téléphone gardée tant qu’elle n’est pas envoyée');
 S.net.writes=true;await c.flushNow();
 assert.equal(Object.values(S.db.cycle_exercises).find(e=>e.id===first).position,0,'envoyée ensuite');
 console.log('programme hors ligne : ok');
})().catch(e=>{console.error(e);process.exit(1)});
