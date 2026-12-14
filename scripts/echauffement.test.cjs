// Échauffement modifiable : proposé d'après la charge de travail, saisie kg × rép., non compté ni envoyé.
const assert=require('assert');
for(const [g,f] of [['SteroidCatalogue','exercise-catalogue'],['SteroidMoves','exercise-guide'],['SteroidCycle','v2-cycle'],['SteroidHistory','v2-history'],['SteroidReview','v2-review'],['SteroidReminders','reminders'],['SteroidUI','ui-v2'],['SteroidPlanner','session-planner'],['SteroidWorkout','workout-store']])globalThis[g]=require('../'+f+'.js');
require('../program-engine.js');
const V2=require('../app-v2.js');
function memory(){const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}}
let t=Date.parse('2026-12-12T09:00:00Z');const now=()=>t;let n=0;const uuid=()=>'00000000-0000-4000-8000-'+String(++n).padStart(12,'0');
const legacy=[{day:'Lundi',title:'Push',ex:[{name:'Développé couché barre',sets:2,reps:'6–8',rest:120}]}];
(async()=>{
 const notes=[];const ctx={storage:memory(),api:null,userId:null,legacyPlan:()=>legacy,answers:()=>null,firstName:()=>'',now,uuid,render:()=>{},notice:m=>notes.push(m),confirm:async()=>true};
 let c=V2.create(ctx);await c.init();
 await c.handle('v2-start',{session:c.state().cycle.sessions[0].id});
 const e=()=>c.state().store.current().exercises[0];
 // Replié par défaut ; « Modifier » ouvre la saisie.
 assert.match(c.todayHTML(),/v2-warm is-compact/);await c.handle('v2-warm-toggle');
 // Sans charge de travail : lignes vides à remplir, 8 puis 4 répétitions.
 let h=c.todayHTML();assert.match(h,/Indique ta charge de travail/);assert.match(h,/data-v2-warm="reps"[^>]*data-i="0"[^>]*value="8"/);
 // Charge de travail 100 kg : 50 kg × 8 puis 75 kg × 4.
 c.input({ex:e().id,set:1,field:'weight',value:'100'});
 h=c.todayHTML();assert.match(h,/\(100 kg\)/);assert.match(h,/data-v2-warm="weight"[^>]*data-i="0"[^>]*value="50"/);assert.match(h,/data-v2-warm="weight"[^>]*data-i="1"[^>]*value="75"/);
 // Saisie : la 2e série passe à 80 kg × 3 ; la proposition de la 1re suit toujours la charge de travail.
 c.warmInput({ex:e().id,i:'1',field:'weight',value:'80'});c.warmInput({ex:e().id,i:'1',field:'reps',value:'3'});
 c.input({ex:e().id,set:1,field:'weight',value:'120'});
 h=c.todayHTML();assert.match(h,/data-i="0"[^>]*value="60"/);assert.match(h,/data-v2-warm="weight"[^>]*data-i="1"[^>]*value="80"/);assert.match(h,/data-v2-warm="reps"[^>]*data-i="1"[^>]*value="3"/);
 // Valeur absurde refusée et signalée, jamais tronquée.
 c.warmInput({ex:e().id,i:'0',field:'weight',value:'9999'});assert.match(notes.at(-1),/entre 0 et 500/);assert.match(c.todayHTML(),/data-i="0"[^>]*value="60"/);
 // Fait / pas fait.
 await c.handle('v2-warm-done',{ex:e().id,i:'0'});assert.match(c.todayHTML(),/v2-warm-row is-done/);
 // Gardé au rechargement de l'app.
 c=V2.create(ctx);await c.init();await c.handle('v2-warm-toggle');h=c.todayHTML();assert.match(h,/data-v2-warm="weight"[^>]*data-i="1"[^>]*value="80"/);assert.match(h,/v2-warm-row is-done/);
 // Non compté : aucune série en plus dans la séance.
 assert.equal(e().sets.length,2);assert(e().sets.every(s=>!s.completed));
 // Disparaît dès la première série de travail validée.
 c.input({ex:e().id,set:1,field:'reps',value:'8'});await c.handle('v2-set',{ex:e().id,set:'1'});assert.doesNotMatch(c.todayHTML(),/v2-warm/);
 console.log('échauffement modifiable : ok');
})().catch(err=>{console.error(err);process.exit(1)});
