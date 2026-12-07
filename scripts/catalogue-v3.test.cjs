// Générateur v3, tâche 1 : étiquettes du catalogue (zones, stabilité, matériel à domicile).
const assert=require('assert');
const C=require('../exercise-catalogue.js');
globalThis.SteroidCatalogue=C;
const G=require('../exercise-guide.js');
assert.deepEqual([...C.ZONES],['epaules','genoux','dos','poignets']);
assert.deepEqual([...C.GEAR],['banc','barre-traction','elastiques']);
for(const e of C.CATALOGUE){
 assert(Array.isArray(e.stress)&&e.stress.every(z=>C.ZONES.includes(z)),'stress : '+e.key);
 assert(['machine','guide','libre','corps'].includes(e.stability),'stabilité : '+e.key);
 assert(!e.needs||C.GEAR.includes(e.needs),'needs : '+e.key);
 assert(G.BY_KEY[e.key],'dessin : '+e.key);
}
const NEW=['tractions','rowing-elastique','tirage-vertical-elastique','elevations-laterales-elastique','curl-elastique','extension-triceps-elastique','oiseau-elastique'];
for(const k of NEW)assert(C.byKey(k),'nouvelle clé : '+k);
const by=C.byKey,av=C.available;
assert.equal(av(by('rowing-elastique'),{equipment:'none'}),false);
assert.equal(av(by('rowing-elastique'),{equipment:'none',gear:['elastiques']}),true);
assert.equal(av(by('rowing-elastique'),{equipment:'dumbbells',gear:['elastiques']}),true);
assert.equal(av(by('rowing-elastique'),{equipment:'gym',gear:['elastiques']}),false);
assert.equal(av(by('tractions'),{equipment:'gym'}),true);
assert.equal(av(by('tractions'),{equipment:'none'}),false);
assert.equal(av(by('tractions'),{equipment:'none',gear:['barre-traction']}),true);
assert.equal(av(by('developpe-couche-halteres'),{equipment:'dumbbells',gear:['banc']}),true);
assert.equal(av(by('developpe-couche-halteres'),{equipment:'dumbbells'}),false);
assert.equal(av(by('developpe-couche-halteres'),{equipment:'none',gear:['banc']}),false);
assert.equal(av(by('gainage'),{equipment:'none'}),true);
assert(by('hack-squat').stress.includes('genoux'));
assert(by('souleve-de-terre-roumain').stress.includes('dos'));
assert(by('developpe-couche-barre').stress.includes('poignets'));
assert(by('developpe-epaules-machine').stress.includes('epaules'));
assert.deepEqual([...by('pec-deck').stress],[]);
assert.equal(by('presse-a-cuisses').stability,'machine');
assert.equal(by('pompes').stability,'corps');
assert.equal(by('tirage-horizontal-poulie').stability,'guide');
// « Machine prise » à domicile : un élastique n'est proposé qu'avec des élastiques.
const alt=(k,o)=>C.alternatives(k,o).map(e=>e.key);
assert(!alt('rowing-avec-sac-a-dos',{equipment:'none'}).includes('rowing-elastique'));
assert(alt('rowing-avec-sac-a-dos',{equipment:'none',gear:['elastiques']}).includes('rowing-elastique'));
// « Tractions » se résout sans ambiguïté et ne vole pas « Tractions assistées ».
assert.equal(C.resolveName('Tractions').key,'tractions');
assert.equal(C.resolveName('Tractions assistées').key,'tractions-assistees');
console.log('catalogue v3 OK');
