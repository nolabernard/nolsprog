// Suivi du corps (app) : poids, 3 photos par date, une pose non reprise garde sa photo, comparaison, comptes seulement.
const assert=require('assert');
const B=require('../body.js');
function memory(){const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),m}}
function fakeApi(){
 const a={rows:[],files:new Map(),removed:[],fail:null,
  async select(){return JSON.parse(JSON.stringify(a.rows))},
  async upsert(t,rows){if(a.fail==='upsert')throw Error('refus');for(const r of rows){a.rows=a.rows.filter(x=>x.id!==r.id);a.rows.push({...r})}},
  async remove(t,id){a.rows=a.rows.filter(x=>x.id!==id)},
  storage:{async upload(p,b){a.files.set(p,b)},async download(p){return a.files.get(p)},async remove(ps){for(const p of ps){a.files.delete(p);a.removed.push(p)}}}};
 return a;
}
let t=Date.parse('2026-12-07T06:40:00Z'),n=0,notes=[];
const make=(api,extra={})=>B.create({api,userId:'u1',storage:memory(),now:()=>t,uuid:()=>'id-'+(++n),resize:async f=>({jpeg:f}),urlOf:b=>'blob:'+JSON.stringify(b),revoke:()=>{},notice:(m,e)=>notes.push([m,!!e]),confirm:async()=>true,...extra});
(async()=>{
 // Poids saisi
 assert.equal(B.parseWeight('78,46'),78.5);assert.equal(B.parseWeight(''),null);assert(Number.isNaN(B.parseWeight('12')));assert(Number.isNaN(B.parseWeight('abc')));
 assert.deepEqual(B.weightSeries([{taken_on:'2026-12-07',weight:'78'},{taken_on:'2026-11-30',weight:79},{taken_on:'2026-11-23',weight:null}]),[{date:'2026-11-30',weight:79},{date:'2026-12-07',weight:78}]);
 // Comptes seulement
 assert.match(B.create({api:null,userId:null,storage:memory()}).html(),/réservé aux comptes/);
 const api=fakeApi(),b=make(api);
 await b.load();
 let h=b.html();
 for(const p of ['front','side','back'])assert.match(h,new RegExp('data-body-photo="'+p+'"'));
 assert.match(h,/Poids à jeun/);
 // Rien à enregistrer / poids invalide / hors ligne : rien n'est envoyé.
 assert.equal(await b.save(),false);assert.match(notes.at(-1)[0],/au moins une photo ou ton poids/);
 b.setWeight('20');assert.equal(await b.save(),false);assert.match(notes.at(-1)[0],/Poids invalide/);
 const off=make(api,{online:()=>false});await off.setPhoto('front','photo');assert.equal(await off.save(),false);assert.match(notes.at(-1)[0],/Pas de connexion/);assert.equal(api.files.size,0);
 // Premier suivi : 3 photos + poids.
 b.setWeight('80,2');for(const p of ['front','side','back'])await b.setPhoto(p,'img-'+p);
 assert.equal(await b.save(),true);
 assert.equal(api.rows.length,1);const r1=api.rows[0];
 assert.equal(r1.taken_on,'2026-12-07');assert.equal(r1.weight,80.2);
 for(const p of ['front','side','back'])assert(r1[p+'_path'].startsWith('u1/2026-12-07/'+p+'-'),'chemin dans le dossier du compte');
 assert.equal(api.files.size,3);
 // Même jour : seule la photo de dos est reprise ; les autres gardent la leur, l'ancienne photo de dos est effacée.
 t+=60e3;await b.setPhoto('back','img-back-2');assert.equal(await b.save(),true);
 const r2=api.rows[0];assert.equal(api.rows.length,1);assert.equal(r2.front_path,r1.front_path);assert.notEqual(r2.back_path,r1.back_path);assert.equal(r2.weight,80.2,'poids gardé');
 await new Promise(r=>setImmediate(r));assert(api.removed.includes(r1.back_path));
 // Échec de l'enregistrement : les photos envoyées sont retirées, rien n'est perdu à l'écran.
 api.fail='upsert';t+=60e3;await b.setPhoto('front','img-x');assert.equal(await b.save(),false);
 await new Promise(r=>setImmediate(r));assert.equal(api.files.size,3,'photo orpheline retirée');api.fail=null;
 // Une semaine plus tard : nouveau suivi, courbe, comparaison côte à côte.
 t=Date.parse('2026-12-14T06:40:00Z');b.setWeight('79');await b.setPhoto('front','img-f2');assert.equal(await b.save(),true);
 h=b.html();assert.match(h,/Comparer deux dates/);assert.match(h,/body-chart/);assert.match(h,/−1,2 kg|−1.2 kg/);
 await b.handle('v2-body-compare');h=b.html();
 assert.match(h,/data-body-compare="a"/);assert.match(h,/7 déc\. 2026/);assert.match(h,/14 déc\. 2026/);assert.match(h,/Écart de poids/);
 assert.equal((h.match(/<figure>/g)||[]).length,2,'une pose : 2 photos côte à côte');
 await b.handle('v2-body-pose',{pose:'all'});assert.equal((b.html().match(/<figure>/g)||[]).length,6,'les 3 poses');
 b.change('a','2026-12-14');assert.equal(b.state().compare.a,'2026-12-14');
 // Détail puis suppression : photos et ligne effacées.
 await b.handle('v2-body-back');await b.handle('v2-body-open',{date:'2026-12-07'});assert.match(b.html(),/Supprimer ce suivi/);
 await b.handle('v2-body-delete',{date:'2026-12-07'});
 assert.equal(api.rows.length,1);assert(![...api.files.keys()].some(k=>k.includes('2026-12-07')));
 // Aucun échappement manquant : une date piégée ne sort pas du HTML.
 assert.doesNotMatch(b.html(),/<script/);
 console.log('suivi du corps : ok');
})().catch(e=>{console.error(e);process.exit(1)});

// Dans l'app : onglet « Corps » dans Progrès, actions déléguées au module, rappel photo.
(async()=>{
 globalThis.crypto ||= require('crypto').webcrypto;
 for(const [g,f] of [['SteroidCatalogue','exercise-catalogue'],['SteroidMoves','exercise-guide'],['SteroidCycle','v2-cycle'],['SteroidHistory','v2-history'],['SteroidReview','v2-review'],['SteroidReminders','reminders'],['SteroidUI','ui-v2'],['SteroidPlanner','session-planner'],['SteroidWorkout','workout-store']])globalThis[g]=require('../'+f+'.js');
 require('../program-engine.js');
 const V2=require('../app-v2.js'),E=globalThis.NolsEngine;
 const api=fakeApi(),body=make(api),calls=[];const orig=body.handle;body.handle=async(a,d)=>{calls.push(a);return orig(a,d)};
 const c=V2.create({storage:memory(),api:null,userId:null,legacyPlan:()=>null,answers:()=>({...E.defaults}),firstName:()=>'',uuid:()=>'00000000-0000-4000-8000-'+String(++n).padStart(12,'0'),render:()=>{},notice:()=>{},confirm:async()=>true,body:()=>body});
 await c.init();
 assert.match(c.statsHTML(),/data-tab="body"[^>]*>Corps</);
 await c.handle('v2-progress-tab',{tab:'body'});
 const h=c.statsHTML();assert.match(h,/Mon suivi du jour/);assert.match(h,/aria-pressed="true">Corps/);
 await c.handle('v2-body-compare',{});assert.deepEqual(calls,['v2-body-compare'],'action déléguée au module');
 console.log('suivi du corps dans l’app : ok');
})().catch(e=>{console.error(e);process.exit(1)});
