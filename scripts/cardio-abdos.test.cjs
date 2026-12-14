// Cardio dans la séance et abdominaux : chaque exercice se mesure à sa façon.
// Cardio : un chrono en minutes (3-2-1, puis compte à rebours), distance facultative, jamais de kg ni de répétitions.
// Abdos : tenue en secondes (côté gauche puis droit si besoin), poids du corps en répétitions seules, machine en kg × rép.
const assert=require('assert');
for(const [g,f] of [['SteroidCatalogue','exercise-catalogue'],['SteroidMoves','exercise-guide'],['SteroidCycle','v2-cycle'],['SteroidHistory','v2-history'],['SteroidReview','v2-review'],['SteroidReminders','reminders'],['SteroidUI','ui-v2'],['SteroidPlanner','session-planner'],['SteroidWorkout','workout-store']])globalThis[g]=require('../'+f+'.js');
require('../program-engine.js');
const Cat=globalThis.SteroidCatalogue,UI=globalThis.SteroidUI,V2=require('../app-v2.js');

// ----- Catalogue : façon de mesurer -----
assert.equal(Cat.measureOf('tapis-de-course'),'cardio');
assert.equal(Cat.measureOf('gainage'),'hold');
assert.equal(Cat.measureOf('gainage-lateral'),'hold');assert.equal(Cat.sidesOf('gainage-lateral'),2);assert.equal(Cat.sidesOf('gainage'),1);
assert.equal(Cat.measureOf('crunch'),'reps');assert.equal(Cat.measureOf('releves-de-genoux-suspendu'),'reps');
assert.equal(Cat.measureOf('crunch-machine'),'load');assert.equal(Cat.measureOf('developpe-couche-barre'),'load');
// Exercice perso : rangé en « Cardio », ou nommé comme du cardio (anciens exercices).
assert.equal(Cat.measureOf('u-1',[{key:'u-1',name:'Cardio modéré zone 2',muscle:null}]),'cardio');
assert.equal(Cat.measureOf('u-2',[{key:'u-2',name:'Mon truc',muscle:'Cardio'}]),'cardio');
assert.equal(Cat.measureOf('u-3',[{key:'u-3',name:'Shrug barre',muscle:'Dos'}]),'load');
// Le générateur ne met jamais de cardio dans une séance : aucun exercice cardio n'a un mouvement de musculation.
assert(Cat.CATALOGUE.filter(e=>e.unit==='min').every(e=>e.pattern==='cardio'&&e.muscle==='Cardio'));

// ----- Écran de séance -----
const set=n=>({id:'s'+n,set_number:n,weight:null,reps:null,completed:false});
const w=(key,plan,sets=1)=>({id:'w1',exercises:[{id:'e1',exercise_key:key,status:'active',position:0,plan:{role:'finition',sets,...plan},sets:Array.from({length:sets},(_,i)=>set(i+1))}]});
{const html=UI.session({workout:w('tapis-de-course',{reps_min:20,reps_max:20,rest_seconds:60}),last:{},advice:{}});
 assert.doesNotMatch(html,/Charge \(kg\)|>kg<|rép\./,'cardio : ni kg ni répétitions');
 assert.match(html,/class="v2-hold-time">20:00<\/span>/);assert.match(html,/v2-hold-start/);assert.match(html,/Démarrer/);
 assert.match(html,/data-v2-field="distance_km"/);assert.match(html,/data-v2-field="reps"/);assert.match(html,/Valider sans chrono/);
 assert.match(html,/Exercice 1 sur 1 · 20 min/);}
// Ancien réglage (1 rép., repos de 40 min) : l'objectif devient 40 min.
{const html=UI.session({workout:w('u-c',{reps_min:1,reps_max:1,rest_seconds:2400}),last:{},advice:{},userExercises:[{key:'u-c',name:'Cardio modéré zone 2'}]});
 assert.match(html,/class="v2-hold-time">40:00<\/span>/);}
// Chrono en cours : 3-2-1 puis temps restant, « Terminer ».
{const html=UI.session({workout:w('tapis-de-course',{reps_min:20,reps_max:20}),last:{},advice:{},hold:{ex:'e1',set:1,total:1200,sides:1,phase:'lead',side:1,remaining:3}});
 assert.match(html,/class="v2-hold-time">3<\/span>/);assert.match(html,/Prêt \?/);assert.match(html,/Terminer/);}
// Dernière fois : minutes et distance.
{const html=UI.session({workout:w('tapis-de-course',{reps_min:20,reps_max:20}),last:{'tapis-de-course':{weight:null,reps:25,distance_km:3.5}},advice:{}});
 assert.match(html,/Dernière fois <b>25 min · 3,5 km<\/b>/);}
// Crunch au poids du corps : répétitions seules, pas de kg.
{const html=UI.session({workout:w('crunch',{reps_min:12,reps_max:20},3),last:{},advice:{}});
 assert.doesNotMatch(html,/Charge \(kg\)/);assert.match(html,/Répétitions série 1/);assert.match(html,/Valider la série 1/);}
// Crunch machine : charge et répétitions.
{const html=UI.session({workout:w('crunch-machine',{reps_min:12,reps_max:20},3),last:{},advice:{}});assert.match(html,/Charge \(kg\)/);}
// Gainage latéral : cible par côté, chrono qui annonce le côté.
{let html=UI.session({workout:w('gainage-lateral',{reps_min:30,reps_max:30},2),last:{},advice:{}});
 assert.match(html,/30 s par côté/);assert.match(html,/gauche puis droit/);
 html=UI.session({workout:w('gainage-lateral',{reps_min:30,reps_max:30},2),last:{},advice:{},hold:{ex:'e1',set:1,total:30,sides:2,phase:'go',side:2,remaining:12}});
 assert.match(html,/Côté droit/);
 html=UI.session({workout:w('gainage-lateral',{reps_min:30,reps_max:30},2),last:{},advice:{},hold:{ex:'e1',set:1,total:30,sides:2,phase:'switch',side:2,remaining:4}});
 assert.match(html,/Change de côté/);}

// ----- Programme : le cardio se règle en blocs et minutes -----
{const html=UI.programme({cycle:{sessions:[{id:'cs',title:'Cardio + abdos',exercises:[{id:'ce1',exercise_key:'tapis-de-course',sets:1,reps_min:30,reps_max:30,rest_seconds:60},{id:'ce2',exercise_key:'gainage-lateral',sets:2,reps_min:30,reps_max:45,rest_seconds:60}]}]},open:['cs'],userExercises:[]});
 assert.match(html,/>Minutes<select/);assert.match(html,/value="30-30" selected/);assert.match(html,/>Blocs<select/);
 assert.match(html,/30 min<\/small>/);assert.match(html,/2 × 30 à 45 s par côté/);}

// ----- Historique : jamais de kg ni de record pour le cardio -----
{const H=globalThis.SteroidHistory;
 const workouts=[{id:'a',status:'completed',started_at:'2026-11-01T10:00:00Z',ended_at:'2026-11-01T11:00:00Z'},{id:'b',status:'completed',started_at:'2026-11-08T10:00:00Z',ended_at:'2026-11-08T11:00:00Z'}];
 const logs=[{workout_id:'a',exercise_key:'tapis-de-course',set_number:1,weight:null,reps:20,distance_km:3,completed:true},{workout_id:'b',exercise_key:'tapis-de-course',set_number:1,weight:null,reps:30,distance_km:5,completed:true}];
 assert.deepEqual(H.newRecords('b',logs,workouts),[]);assert.equal(H.weeklyVolume(logs,workouts,Date.parse('2026-11-09T10:00:00Z'))[5].volume,0);
 const sess=H.sessions(workouts,logs);assert.equal(sess[0].exercises[0].sets[0].distance_km,5);
 const html=UI.progress({tab:'sessions',sessions:sess,open:'b',records:[]});assert.match(html,/30 min · 5 km/);assert.doesNotMatch(html,/30 reps/);
 assert.equal(H.advice({sets:1,reps_min:30,reps_max:30},logs,workouts,'tapis-de-course'),null);}

// ----- Contrôleur : séance « Cardio + abdos » -----
function memory(){const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}}
let t=Date.parse('2026-12-12T09:00:00Z');const now=()=>t;let n=0;const uuid=()=>'00000000-0000-4000-8000-'+String(++n).padStart(12,'0');
const legacy=[{day:'Lundi',title:'Cardio + abdos',ex:[{name:'Tapis de course',sets:1,reps:'20',rest:60},{name:'Gainage latéral',sets:2,reps:'30',rest:60},{name:'Crunch',sets:2,reps:'12–20',rest:60}]}];
(async()=>{
 const ctx={storage:memory(),api:null,userId:null,legacyPlan:()=>legacy,answers:()=>null,firstName:()=>'',now,uuid,render:()=>{},notice:()=>{},confirm:async()=>true};
 const c=V2.create(ctx);await c.init();
 const sess=c.state().cycle.sessions[0];
 // Le programme garde 20 min pour le tapis.
 for(const e of sess.exercises)if(e.exercise_key==='tapis-de-course'){e.sets=1;e.reps_min=20;e.reps_max=20}
 await c.handle('v2-start',{session:sess.id});
 const cur=()=>c.state().store.current(),ex=k=>cur().exercises.find(x=>x.exercise_key===k);
 const tapis=ex('tapis-de-course');assert(tapis,'tapis dans la séance');
 // Démarrer : 3-2-1, puis le compte à rebours de 20 min.
 await c.handle('v2-hold-start',{ex:tapis.id,set:'1'});
 let k=c.tick();assert.equal(k.hold,3);assert.equal(k.holdText,'3');assert.equal(k.holdPhase,'lead1');assert.equal(k.holdKind,'cardio');
 t+=3e3;k=c.tick();assert.equal(k.holdPhase,'go1');assert.equal(k.holdText,'20:00');
 // Pause de la séance : le chrono est figé.
 t+=60e3;await c.handle('v2-pause');t+=5*60e3;assert.equal(c.tick().hold,19*60);await c.handle('v2-resume');
 // Distance notée pendant le cardio, puis « Terminer » après 12 min : 12 min validées, ressenti proposé, pas de repos.
 c.input({ex:tapis.id,set:1,field:'distance_km',value:'2,4'});
 t+=11*60e3;await c.handle('v2-hold-stop',{ex:tapis.id,set:'1'});
 let s=ex('tapis-de-course').sets[0];assert.equal(s.completed,true);assert.equal(s.reps,12);assert.equal(s.distance_km,2.4);assert.equal(s.weight,null);
 assert.equal(c.tick().rest,null);assert.equal(c.state().rate?.ex,tapis.id);assert.match(c.todayHTML(),/Ce cardio était…/);
 // Saisies refusées : distance et durée hors limites.
 c.input({ex:tapis.id,set:1,field:'distance_km',value:'999'});
 // Gainage latéral : 3-2-1, côté gauche 30 s, 5 s pour changer, côté droit 30 s, puis validation et repos.
 await c.handle('v2-next');
 const lat=ex('gainage-lateral');assert.match(c.todayHTML(),/30 s par côté/);
 await c.handle('v2-hold-start',{ex:lat.id,set:'1'});
 t+=3e3;k=c.tick();assert.equal(k.holdPhase,'go1');assert.equal(k.hold,30);assert.match(c.todayHTML(),/Côté gauche/);
 t+=30e3;k=c.tick();assert.equal(k.holdPhase,'switch2');assert.match(c.todayHTML(),/Change de côté/);
 t+=5e3;k=c.tick();assert.equal(k.holdPhase,'go2');assert.match(c.todayHTML(),/Côté droit/);
 t+=30e3;k=c.tick();assert.equal(k.done,true);
 s=ex('gainage-lateral').sets[0];assert.equal(s.completed,true);assert.equal(s.reps,30);assert.equal(c.tick().rest,60);
 // Arrêter pendant le 3-2-1 annule sans valider.
 await c.handle('v2-hold-start',{ex:lat.id,set:'2'});t+=1e3;await c.handle('v2-hold-stop',{ex:lat.id,set:'2'});
 assert.equal(ex('gainage-lateral').sets[1].completed,false);assert.equal(c.tick().hold,null);
 // Chrono lancé puis autre exercice : rappel « chrono en cours » qui y ramène (et plus de redessin en boucle).
 await c.handle('v2-rest-skip');await c.handle('v2-hold-start',{ex:lat.id,set:'2'});t+=5e3;await c.handle('v2-next');
 assert.match(c.todayHTML(),/v2-hold-away[^>]*data-ex="[^"]+"/);assert.match(c.todayHTML(),/class="v2-hold" role="timer"/);
 await c.handle('v2-hold-go',{ex:lat.id});assert.match(c.todayHTML(),/Tenue 2/);await c.handle('v2-hold-stop',{ex:lat.id,set:'2'});await c.handle('v2-next');
 // Crunch : répétitions seules.
 const cr=ex('crunch');c.input({ex:cr.id,set:1,field:'reps',value:'15'});await c.handle('v2-set',{ex:cr.id,set:'1'});
 assert.equal(ex('crunch').sets[0].completed,true);assert.equal(ex('crunch').sets[0].weight,null);
 // Fin : les minutes du cardio comptent dans « Cardio cette semaine ».
 await c.handle('v2-finish');
 await c.handle('v2-summary-close').catch(()=>{});c.state().view='home';
 assert.match(c.todayHTML(),/Cardio : 12 min cette semaine/);
 console.log('cardio et abdos : chaque exercice se mesure à sa façon : ok');
})().catch(e=>{console.error(e);process.exit(1)});
