// Générateur v3 (tâche 4) : branchement dans l'app (cycle v3, cardio, raisons, carte de passage, prise en main).
const assert=require('assert');
globalThis.crypto ||= require('crypto').webcrypto;
for(const [g,f] of [['SteroidCatalogue','exercise-catalogue'],['SteroidMoves','exercise-guide'],['SteroidCycle','v2-cycle'],['SteroidHistory','v2-history'],['SteroidReview','v2-review'],['SteroidReminders','reminders'],['SteroidUI','ui-v2'],['SteroidPlanner','session-planner'],['SteroidWorkout','workout-store']])globalThis[g]=require('../'+f+'.js');
require('../program-engine.js');
globalThis.SteroidBuilder=require('../program-builder.js');
const V2=require('../app-v2.js'),E=globalThis.NolsEngine,C=globalThis.SteroidCycle;
function memory(){const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),m}}
let t=Date.parse('2026-12-07T10:00:00Z');const now=()=>t;let n=0;const uuid=()=>'00000000-0000-4000-8000-'+String(++n).padStart(12,'0');
const legacy=[{day:'Lundi',title:'Push A',ex:[{name:'Développé couché barre',sets:3,reps:'6–8',rest:120}]},{day:'Mardi',title:'Repos',ex:[]},{day:'Mercredi',title:'Legs',ex:[{name:'Presse à cuisses',sets:3,reps:'8–12',rest:120}]}];
(async()=>{
 // buildCycle passe par le v3 dès qu'il est chargé ; le v2 reste disponible.
 assert.equal(E.buildCycle(E.defaults).engineVersion,'v3.0');
 assert.equal(E.buildCycleV2(E.defaults).engineVersion,'v2.0');
 // fromEngine garde le cardio proposé.
 const fat=C.fromEngine(E.buildCycle({...E.defaults,goal:'fatloss'}),{uuid});
 assert.equal(fat.cardio.length,1);assert.equal(fat.cardio[0].cycle_id,fat.id);assert.equal(fat.cardio[0].minutes,30);
 // Cycle plus ancien (repris de la V1) : carte proposée ; « Plus tard » la masque pour ce cycle.
 const answers={...E.defaults,goal:'fatloss',zones:['genoux'],days:[0,2,4]};
 const storage=memory();
 let current=null;
 const ctx={storage,api:null,userId:null,legacyPlan:()=>legacy,answers:()=>current,firstName:()=>'',now,uuid,render:()=>{},notice:()=>{},confirm:async()=>true};
 let c=V2.create(ctx);await c.init();current=answers;
 assert.notEqual(c.state().cycle.engine_version,'v3.0');
 assert.match(c.todayHTML(),/data-action="v2-upgrade"/);
 assert.doesNotMatch(c.programmeHTML(),/Pourquoi ce programme/,'pas de raisons pour un ancien cycle');
 await c.handle('v2-upgrade-later');assert.doesNotMatch(c.todayHTML(),/data-action="v2-upgrade"/);
 // Le passage construit une proposition v3 à partir des réponses actuelles ; rien ne change avant validation.
 storage.removeItem('nolsprog-v2-upgrade:guest');
 const old=c.state().cycle.id;
 await c.handle('v2-upgrade');
 assert.equal(c.state().cycle.id,old,'cycle actuel inchangé');
 assert.equal(c.state().proposal.engine_version,'v3.0');
 assert(!c.state().proposal.sessions.flatMap(s=>s.exercises).some(e=>globalThis.SteroidCatalogue.byKey(e.exercise_key)?.stress.includes('genoux')));
 await c.handle('v2-proposal-accept');
 const cy=c.state().cycle;assert.equal(cy.engine_version,'v3.0');assert.equal(cy.cardio.length,1,'cardio proposé par le générateur');
 assert.doesNotMatch(c.todayHTML(),/data-action="v2-upgrade"/);
 // « Pourquoi ce programme »
 const prog=c.programmeHTML();assert.match(prog,/Pourquoi ce programme/);assert.match(prog,/genoux/);
 // Semaine de prise en main : note en séance, aucun conseil d'augmentation.
 await c.handle('v2-start',{session:cy.sessions[0].id});
 const h=c.todayHTML();assert.match(h,/Semaine de prise en main/);
 assert.doesNotMatch(h,/tente [0-9]/,'pas de conseil d’augmentation');
 assert.equal(C.introWeek(cy,[]),true);
 assert.equal(C.introWeek(cy,Array.from({length:cy.sessions_per_week},(_,i)=>({cycle_id:cy.id,status:'completed',id:'w'+i}))),false);
 assert.equal(C.introWeek({...cy,engine_version:'v2.0'},[]),false);
 // Invité qui a répondu : cycle v3 directement, pas de carte.
 const s2=memory();const c2=V2.create({...ctx,storage:s2,legacyPlan:()=>null,answers:()=>answers});await c2.init();
 assert.equal(c2.state().cycle.engine_version,'v3.0');assert.doesNotMatch(c2.todayHTML(),/data-action="v2-upgrade"/);
 console.log('branchement v3 OK');
})().catch(e=>{console.error(e);process.exit(1)});
