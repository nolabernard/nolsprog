// Fin de séance : « Terminer » toujours accessible (repos compris) et célébration (confettis une fois, 50 phrases).
const assert=require('assert');
globalThis.crypto ||= require('crypto').webcrypto;
for(const [g,f] of [['SteroidCatalogue','exercise-catalogue'],['SteroidMoves','exercise-guide'],['SteroidCycle','v2-cycle'],['SteroidHistory','v2-history'],['SteroidReview','v2-review'],['SteroidReminders','reminders'],['SteroidUI','ui-v2'],['SteroidPlanner','session-planner'],['SteroidWorkout','workout-store']])globalThis[g]=require('../'+f+'.js');
require('../program-engine.js');
const V2=require('../app-v2.js'),E=globalThis.NolsEngine,UI=globalThis.SteroidUI;
function memory(){const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}}
let t=Date.parse('2026-12-07T10:00:00Z'),n=0;
// 50 phrases, toutes différentes, sans emoji ; même séance = même phrase.
assert.equal(UI.MOTIVATION.length,50);assert.equal(new Set(UI.MOTIVATION).size,50);
assert(UI.MOTIVATION.every(p=>p.length<=90&&!/\p{Extended_Pictographic}/u.test(p)));
assert.equal(UI.motivation('w-1'),UI.motivation('w-1'));
assert(new Set(Array.from({length:200},(_,i)=>UI.motivation('w'+i))).size>=30,'les phrases varient d’une séance à l’autre');
(async()=>{
 const c=V2.create({storage:memory(),api:null,userId:null,legacyPlan:()=>null,answers:()=>({...E.defaults}),firstName:()=>'',now:()=>t,uuid:()=>'00000000-0000-4000-8000-'+String(++n).padStart(12,'0'),render:()=>{},notice:()=>{},confirm:async()=>true});
 await c.init();
 await c.handle('v2-start',{session:c.state().cycle.sessions[0].id});
 const w=()=>c.state().store.current(),done=async(e,s)=>{c.input({ex:e.id,set:s.set_number,field:'weight',value:'20'});c.input({ex:e.id,set:s.set_number,field:'reps',value:'10'});await c.handle('v2-set',{ex:e.id,set:String(s.set_number)});t+=1000};
 // Toutes les séries faites, en restant sur le 1er exercice (dernier fait en premier) : « Terminer » est proposé.
 const ex=w().exercises;
 for(let k=ex.length-1;k>=0;k--)for(const s of ex[k].sets)await done(ex[k],s);
 await c.handle('v2-prev');await c.handle('v2-prev');await c.handle('v2-prev');await c.handle('v2-prev');await c.handle('v2-prev');await c.handle('v2-prev');
 assert.equal(c.state().index,0);
 let h=c.todayHTML();
 // Repos en cours (plein écran) sur la dernière série : bouton « Terminer la séance » sans attendre la fin du repos.
 assert(c.state().rest,'repos en cours');assert.match(h,/v2-rest-full[^]*data-action="v2-finish"/,'terminer pendant le repos');
 await c.handle('v2-rest-skip');h=c.todayHTML();assert.match(h,/v2-session-foot[^]*data-action="v2-finish"/,'terminer dans le pied de page');
 // Terminer : confettis une seule fois, phrase de la liste.
 await c.handle('v2-finish');
 h=c.todayHTML();assert.match(h,/class="v2-confetti"/);assert.equal((h.match(/<i style=/g)||[]).length,48);
 const phrase=(h.match(/<p class="v2-motivation">([^<]+)<\/p>/)||[])[1];assert(phrase,'phrase affichée');
 assert(UI.MOTIVATION.map(p=>UI.esc(p)).includes(phrase));
 h=c.todayHTML();assert.doesNotMatch(h,/v2-confetti/,'pas de nouveaux confettis au réaffichage');assert.match(h,/v2-motivation/,'la phrase reste');
 console.log('fin de séance : ok');
})().catch(e=>{console.error(e);process.exit(1)});
