// Une modification refusée par le serveur n'est jamais perdue en silence : gardée, signalée, réessayable, ignorable après confirmation.
const assert=require('assert');
for(const [g,f] of [['SteroidCatalogue','exercise-catalogue'],['SteroidMoves','exercise-guide'],['SteroidCycle','v2-cycle'],['SteroidHistory','v2-history'],['SteroidReview','v2-review'],['SteroidReminders','reminders'],['SteroidPlanner','session-planner'],['SteroidWorkout','workout-store'],['SteroidUI','ui-v2']])globalThis[g]=require('../'+f+'.js');
require('../program-engine.js');
const V2=require('../app-v2.js'),UI=require('../ui-v2.js');
function memory(){const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),m}}
const U='77777777-7777-4777-8777-777777777777';
(async()=>{
 let refuse=true;const notes=[];
 const api={async select(){return []},async remove(){},async fn(){return {}},
  async upsert(table,rows){if(refuse&&table==='cycles'){const e=new Error('refusé');e.status=400;throw e}}};
 const st=memory();let answer=false;
 const c=V2.create({storage:st,api,userId:U,legacyPlan:()=>null,answers:()=>({goal:'muscle',level:'debutant',days:3,equipment:'salle',planMode:'free'}),firstName:()=>'',now:()=>Date.parse('2026-12-04T10:00:00Z'),uuid:(()=>{let n=0;return()=>'00000000-0000-4000-8000-'+String(++n).padStart(12,'0')})(),render:()=>{},notice:(m)=>notes.push(m),confirm:async()=>answer});
 await c.init();await c.flushNow();
 assert.ok(c.refused()>0,'la ligne refusée est gardée');
 assert.ok(JSON.parse(st.getItem('nolsprog-v2-refused:'+U)).length>0,'gardée dans le stockage local');
 assert.ok(notes.some(m=>/refusée par le serveur/.test(m)),'signalée');
 // Ignorer sans confirmer : rien n'est effacé.
 await c.handle('v2-refused-drop');assert.ok(c.refused()>0,'ignorer demande confirmation');
 // Réessayer quand le serveur accepte : la liste se vide.
 refuse=false;await c.handle('v2-refused-retry');assert.equal(c.refused(),0,'réessai réussi');
 // Fin de séance : message honnête si une partie a été refusée.
 const w={id:'w1',exercises:[]};
 assert.match(UI.summary({workout:w,refused:1}),/refusée par le serveur/);
 assert.doesNotMatch(UI.summary({workout:w,refused:0,pending:0}),/refusée/);
 console.log('refus de synchronisation : ok');
})().catch(e=>{console.error(e);process.exit(1)});
