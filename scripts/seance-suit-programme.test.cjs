// Programme modifié pendant une séance : la séance en cours suit, sans jamais toucher une série validée.
const assert=require('assert');
const W=require('../workout-store.js');
function memory(){const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),m}}
let n=0;const uuid=()=>'00000000-0000-4000-8000-'+String(++n).padStart(12,'0');
const store=W.createWorkoutStore({storage:memory(),api:null,userId:'u',now:()=>Date.parse('2026-12-07T10:00:00Z'),uuid});
const ex=(id,key,sets,o={})=>({id,exercise_key:key,role:o.role||'base',sets,reps_min:o.min||8,reps_max:o.max||12,rest_seconds:o.rest||120});
const session={id:'cs',cycle_id:'cy',exercises:[ex('a','hack-squat',3),ex('b','leg-curl-assis',2),ex('c','mollets-debout',2),ex('d','leg-extension',2)]};
store.start(session);
const w=()=>store.current(),byRef=id=>w().exercises.find(e=>(e.plan_ref??e.cycle_exercise_id)===id);
// 2 séries validées sur le hack squat, rien ailleurs.
store.logSet(byRef('a').id,1,{weight:100,reps:10,completed:true});store.logSet(byRef('a').id,2,{weight:100,reps:9,completed:true});
const r=store.applyPlan({id:'cs',cycle_id:'cy',exercises:[
 ex('a','hack-squat',1,{min:6,max:8,rest:150}), // 1 série prévue : les 2 validées restent, la 3e (non faite) part
 ex('d','leg-extension',4),                       // remonté en 2e position, 4 séries
 ex('b','leg-curl-allonge',2),                    // changé, pas commencé : remplacé
 ex('e','hip-thrust',3)                           // ajouté ; « mollets » (c) retiré
]},{last:{'hip-thrust':{weight:80,reps:10}}});
assert(r.changed,'la séance a changé');
const a=byRef('a');assert.equal(a.sets.length,2);assert(a.sets.every(s=>s.completed));assert.deepEqual([a.plan.reps_min,a.plan.reps_max,a.plan.rest_seconds],[6,8,150]);
const d=byRef('d');assert.equal(d.sets.length,4);assert.deepEqual(d.sets.map(s=>s.set_number),[1,2,3,4]);
const b=byRef('b');assert.equal(b.exercise_key,'leg-curl-allonge');assert.equal(b.substituted_from_key,null);
const e=byRef('e');assert(e,'exercice ajouté');assert.equal(e.sets.length,3);assert.equal(e.sets[0].weight,80);assert.equal(e.cycle_exercise_id,null,'pas de lien vers une ligne de programme pas encore envoyée');
assert.equal(w().exercises.find(x=>x.cycle_exercise_id==='c').status,'skipped','exercice retiré, pas commencé');
const order=[...w().exercises].filter(x=>x.status!=='skipped').sort((x,y)=>x.position-y.position).map(x=>x.plan_ref??x.cycle_exercise_id);
assert.deepEqual(order,['a','d','b','e'],'ordre du programme');
// Un exercice commencé puis retiré du programme reste dans la séance.
store.logSet(byRef('d').id,1,{weight:40,reps:12,completed:true});
store.applyPlan({id:'cs',cycle_id:'cy',exercises:[ex('a','hack-squat',1),ex('b','leg-curl-allonge',2),ex('e','hip-thrust',3)]});
assert.notEqual(byRef('d').status,'skipped');assert.equal(byRef('d').sets.filter(s=>s.completed).length,1);
// Un exercice commencé puis changé dans le programme : les séries faites restent, il n'est pas remplacé.
store.applyPlan({id:'cs',cycle_id:'cy',exercises:[ex('a','presse-a-cuisses',1),ex('b','leg-curl-allonge',2),ex('e','hip-thrust',3)]});
assert.equal(byRef('a').exercise_key,'hack-squat');
// Autre séance du programme : rien ne bouge.
const before=JSON.stringify(w());
assert.equal(store.applyPlan({id:'autre',cycle_id:'cy',exercises:[ex('a','dips',5)]}).changed,false);
assert.equal(JSON.stringify(w()),before);
// Rejouer le même programme ne change rien (idempotent).
const plan={id:'cs',cycle_id:'cy',exercises:[ex('a','hack-squat',1),ex('b','leg-curl-allonge',2),ex('e','hip-thrust',3)]};
store.applyPlan(plan);assert.equal(store.applyPlan(plan).changed,false);
console.log('séance qui suit le programme : ok');

// Dans l'app : « Enregistrer » dans Programme met à jour la séance en cours de cette séance du programme.
(async()=>{
 globalThis.crypto ||= require('crypto').webcrypto;
 for(const [g,f] of [['SteroidCatalogue','exercise-catalogue'],['SteroidMoves','exercise-guide'],['SteroidCycle','v2-cycle'],['SteroidHistory','v2-history'],['SteroidReview','v2-review'],['SteroidReminders','reminders'],['SteroidUI','ui-v2'],['SteroidPlanner','session-planner'],['SteroidWorkout','workout-store']])globalThis[g]=require('../'+f+'.js');
 require('../program-engine.js');
 const V2=require('../app-v2.js'),E=globalThis.NolsEngine;let notes=[];
 const c=V2.create({storage:memory(),api:null,userId:null,legacyPlan:()=>null,answers:()=>({...E.defaults}),firstName:()=>'',now:()=>Date.parse('2026-12-07T10:00:00Z'),uuid,render:()=>{},notice:m=>notes.push(m),confirm:async()=>true});
 await c.init();
 const s0=c.state().cycle.sessions[0],other=c.state().cycle.sessions[1];
 await c.handle('v2-start',{session:s0.id});
 const ce=s0.exercises[0],we=()=>c.state().store.current().exercises.find(e=>e.cycle_exercise_id===ce.id);
 const was=we().sets.length;
 c.change({kind:'sets',ce:ce.id,value:String(was+1)});await c.handle('v2-edit-save');
 assert.equal(we().sets.length,was+1,'série ajoutée dans la séance en cours');
 assert.match(notes.at(-1),/séance en cours est mise à jour/);
 // Une autre séance du programme modifiée : la séance en cours ne bouge pas.
 const n0=c.state().store.current().exercises.length;
 c.change({kind:'sets',ce:other.exercises[0].id,value:'4'});await c.handle('v2-edit-save');
 assert.equal(c.state().store.current().exercises.length,n0);assert.match(notes.at(-1),/prochaine séance/);
 console.log('séance qui suit le programme, dans l’app : ok');
})().catch(e=>{console.error(e);process.exit(1)});
