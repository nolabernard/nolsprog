// Générateur v3 (tâche 2) : règles du spec et invariants sur toutes les combinaisons.
const assert=require('assert');
const {load,combos}=require('./lib/builder-matrix.cjs');
const B=load(),E=globalThis.NolsEngine,C=globalThis.SteroidCatalogue;
const A=x=>({...E.defaults,...x});
const mins=s=>E.estimatedMinutes(s.exercises.map(e=>({name:e.name,sets:e.sets,rest:e.rest})));
const keys=c=>c.sessions.flatMap(s=>s.exercises.map(e=>e.key));
const sets=(c,muscle)=>c.sessions.flatMap(s=>s.exercises).filter(e=>C.byKey(e.key).muscle===muscle).reduce((n,e)=>n+e.sets,0);

// 1. Profil → besoins
assert.equal(B.needs(A({sleep:'under6',job:'physical'})).recovery,-2);
assert.equal(B.needs(A({age:'66'})).recovery,-2);
assert.equal(B.needs(A({sleep:'over8'})).recovery,1);
assert.equal(B.needs(A({level:'advanced',currentSessions:'0'})).level,'intermediate');
assert.equal(B.needs(A({height:'170',weight:'98'})).lowImpact,true);
assert.equal(B.needs(A({})).bmi,null);
// 2. Cibles
assert.equal(B.targets(B.needs(A({level:'intermediate'})),A({})).Pectoraux,10);
assert.equal(B.targets(B.needs(A({level:'intermediate',sleep:'under6'})),A({})).Pectoraux,8);
assert.equal(B.targets(B.needs(A({})),A({feedback:{volume:-1}})).Dos,8);
assert(B.targets(B.needs(A({})),A({priority:['Bras']})).Bras>B.targets(B.needs(A({})),A({})).Bras);
// 8. Cardio
const cardio=x=>B.buildCycle(A(x)).cardio;
assert.deepEqual(cardio({goal:'fatloss'}),[{type:'velo',minutes:30,per_week:2}]);
assert.deepEqual(cardio({goal:'fatloss',sleep:'under6'}),[{type:'velo',minutes:20,per_week:2}]);
assert.deepEqual(cardio({goal:'fitness',equipment:'none'}),[{type:'marche',minutes:20,per_week:2}]);
assert.deepEqual(cardio({goal:'restart'}),[{type:'marche',minutes:20,per_week:1}]);
assert.deepEqual(cardio({goal:'muscle'}),[]);
// 5. Zones, exercices évités, méthode
const knees=B.buildCycle(A({zones:['genoux']}));
assert(!keys(knees).some(k=>C.byKey(k).stress.includes('genoux')),'genoux ménagés en salle');
assert(!keys(B.buildCycle(A({avoidKeys:['hack-squat','presse-a-cuisses']}))).some(k=>['hack-squat','presse-a-cuisses'].includes(k)));
assert(!keys(B.buildCycle(A({avoid:'presse'}))).some(k=>/presse/.test(k)),'ancien texte « presse »');
assert.equal(B.buildCycle(A({daysCount:'3',level:'beginner'})).method,'fullbody');
assert.equal(B.buildCycle(A({daysCount:'4',days:[0,1,3,4],method:'ppl'})).method,'ppl');
assert.equal(B.buildCycle(A({daysCount:'4',days:[0,1,3,4]})).method,'upperlower');
assert(sets(B.buildCycle(A({priority:['Bras']})),'Bras')>sets(B.buildCycle(A({})),'Bras'),'priorité Bras');
// Domicile : élastiques seulement si cochés ; jamais en salle.
assert(!keys(B.buildCycle(A({equipment:'none'}))).some(k=>C.byKey(k).needs));
assert(keys(B.buildCycle(A({equipment:'none',gear:['elastiques']}))).some(k=>C.byKey(k).needs==='elastiques'));
assert(!keys(B.buildCycle(A({equipment:'gym',gear:['elastiques']}))).some(k=>C.byKey(k).needs==='elastiques'));
// Déterminisme et explications
assert.equal(JSON.stringify(B.buildCycle(A({zones:['dos']}))),JSON.stringify(B.buildCycle(A({zones:['dos']}))));
const why=B.explain(A({zones:['genoux'],sleep:'under6',goal:'fatloss',priority:['Dos']})).map(r=>r.topic);
for(const t of ['method','time','volume','zones','cardio','priority'])assert(why.includes(t),'raison '+t);
assert(B.explain(A({limitations:'yes'})).some(r=>r.topic==='zones'),'ancienne réponse « limitation »');
assert(!B.explain(A({})).some(r=>/IMC|poids|obès/i.test(r.text)),'aucun mot sur le poids');
// Invité et démo : réponses par défaut.
assert.equal(B.buildCycle(E.defaults).engineVersion,'v3.0');

// Matrice : invariants
let count=0;
for(const c of combos()){
 const a=A({...c,days:[0,1,2,3,4,5,6].slice(0,Number(c.daysCount))}),cy=B.buildCycle(a),label=JSON.stringify(c);
 count++;
 assert(cy.sessions.length>0,label);
 const avoided=new Set([...(a.avoidKeys||[])]);
 for(const s of cy.sessions){
  assert(s.exercises.length>0,'séance vide '+label);
  assert(mins(s)<=Number(c.duration),'durée '+mins(s)+' > '+c.duration+' '+label);
  for(const e of s.exercises){
   const x=C.byKey(e.key);assert(x,'clé '+e.key);
   assert(C.available(x,{equipment:c.equipment,gear:c.equipment==='gym'?[]:a.gear||[]}),'matériel '+e.key+' '+label);
   assert(!avoided.has(e.key),'évité '+e.key);
   if(/squat|dips/.test(a.avoid||''))assert(!/squat|dips/i.test(x.name),'texte évité '+x.name);
   assert(e.sets>=2&&e.sets<=4&&e.repsMin<=e.repsMax&&e.rest>=60,'paramètres '+e.key);
   if(x.unit==='s')assert(e.repsMin>=20,'gainage en secondes');
  }
 }
 if(c.equipment==='gym'&&(a.zones||[]).length===1)assert(!keys(cy).some(k=>C.byKey(k).stress.includes(a.zones[0])),'zone '+a.zones[0]+' '+label);
}
assert.equal(count,4050);
console.log('générateur v3 OK ('+count+' combinaisons)');
