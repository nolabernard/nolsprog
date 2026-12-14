// Pas de charge : haltères de 2 en 2 kg, autres charges au demi-kilo ; saisie à la main toujours possible.
const assert=require('assert');
globalThis.SteroidCatalogue=require('../exercise-catalogue.js');globalThis.SteroidMoves=require('../exercise-guide.js');
const Cat=globalThis.SteroidCatalogue,C=require('../v2-cycle.js'),H=require('../v2-history.js'),UI=require('../ui-v2.js');
assert.equal(Cat.loadStep('developpe-couche-halteres'),2);assert.equal(Cat.loadStep('curl-marteau-halteres'),2);
assert.equal(Cat.loadStep('developpe-couche-barre'),0.5);assert.equal(Cat.loadStep('presse-a-cuisses'),0.5);
assert.equal(Cat.loadStep('u-1',[{key:'u-1',name:'Rowing haltère'}]),2);
// Échauffement aux haltères : paires existantes (nombres pairs).
assert.deepEqual(C.warmup(42,true),[{weight:22,reps:8},{weight:32,reps:4}]);assert.deepEqual(C.warmup(42),[{weight:21,reps:8},{weight:32,reps:4}]);
assert.equal(H.increment(42,'developpe-couche-halteres'),2);assert.equal(H.increment(42,'developpe-couche-barre'),1.25);
const w=key=>({id:'w',exercises:[{id:'e',exercise_key:key,status:'active',position:0,plan:{role:'base',sets:2,reps_min:6,reps_max:8},sets:[1,2].map(n=>({id:'s'+n,set_number:n,weight:null,reps:null,completed:false}))}]});
let h=UI.session({workout:w('developpe-couche-halteres')});
assert.match(h,/data-f="weight" data-d="-2"/);assert.match(h,/Ajouter 2 kg/);assert.match(h,/pas de 2 kg/);assert.match(h,/data-v2-field="weight"[^>]*inputmode="decimal"/);
h=UI.session({workout:w('developpe-couche-barre')});assert.match(h,/data-f="weight" data-d="0.5"/);assert.match(h,/Ajouter 0,5 kg/);
console.log('pas de charge : ok');
