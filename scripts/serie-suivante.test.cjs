// Charge saisie à la main sur une série : les séries suivantes pas encore faites la reprennent (sauf si déjà changées).
const assert=require('assert');
for(const [g,f] of [['SteroidCatalogue','exercise-catalogue'],['SteroidMoves','exercise-guide'],['SteroidCycle','v2-cycle'],['SteroidHistory','v2-history'],['SteroidReview','v2-review'],['SteroidReminders','reminders'],['SteroidUI','ui-v2'],['SteroidPlanner','session-planner'],['SteroidWorkout','workout-store']])globalThis[g]=require('../'+f+'.js');
require('../program-engine.js');const V2=require('../app-v2.js');
const m=new Map(),storage={getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};
let t=Date.parse('2026-12-17T09:00:00Z'),n=0;
(async()=>{
 const c=V2.create({storage,api:null,userId:null,legacyPlan:()=>[{day:'Lundi',title:'Push',ex:[{name:'Développé couché haltères',sets:4,reps:'4–6',rest:150}]}],answers:()=>null,firstName:()=>'',now:()=>t,uuid:()=>'00000000-0000-4000-8000-'+String(++n).padStart(12,'0'),render:()=>{},notice:()=>{},confirm:async()=>true});
 await c.init();await c.handle('v2-start',{session:c.state().cycle.sessions[0].id});
 const e=()=>c.state().store.current().exercises[0],w=k=>e().sets[k-1].weight,r=k=>e().sets[k-1].reps;
 // Série 1 : 42 kg × 6 tapés à la main, validée : la série 2 propose 42 kg × 6.
 c.input({ex:e().id,set:1,field:'weight',value:'4'});c.input({ex:e().id,set:1,field:'weight',value:'42'});c.input({ex:e().id,set:1,field:'reps',value:'6'});
 await c.handle('v2-set',{ex:e().id,set:'1'});
 assert.equal(w(2),42);assert.equal(r(2),6);assert.equal(w(4),42);
 // Série 3 changée à la main (40 kg) : la 4 suit. Puis série 2 à 44 kg : les séries 3 et 4, déjà changées, gardent 40.
 c.input({ex:e().id,set:3,field:'weight',value:'40'});assert.equal(w(4),40);
 c.input({ex:e().id,set:2,field:'weight',value:'44'});assert.equal(w(2),44);assert.equal(w(3),40);assert.equal(w(4),40);
 // Une série déjà validée ne bouge jamais ; une saisie refusée ne se recopie pas.
 c.input({ex:e().id,set:2,field:'weight',value:'9999'});assert.equal(w(1),42);assert.equal(w(4),40);
 // Virgule acceptée.
 c.input({ex:e().id,set:4,field:'weight',value:'42,5'});assert.equal(w(4),42.5);
 console.log('charge reprise par les séries suivantes : ok');
})().catch(err=>{console.error(err);process.exit(1)});
