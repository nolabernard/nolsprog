// Matrice du générateur v3 : combinaisons du questionnaire + zones, matériel, récupération (spec §6).
globalThis.crypto ||= require('crypto').webcrypto;
function load(){globalThis.SteroidCatalogue=require('../../exercise-catalogue.js');require('../../program-engine.js');return require('../../program-builder.js')}
const EXTRAS=[{},{zones:['genoux']},{zones:['epaules','poignets']},{zones:['epaules','genoux','dos','poignets']},{sleep:'under6',job:'physical',age:'58'},
 {gear:['banc','barre-traction','elastiques']},{priority:['Bras','Épaules']},{avoid:'squat, dips',limitations:'yes'},{avoidKeys:['presse-a-cuisses','tractions-assistees']},
 {height:'170',weight:'98'},{feedback:{volume:-1,avoidSoft:['hack-squat'],stale:['developpe-couche-barre']}}];
function* combos(){
 let i=0;
 for(const method of ['auto','fullbody','upperlower','ppl','split','hybrid'])
 for(const daysCount of ['2','3','4','5','6'])
 for(const level of ['beginner','intermediate','advanced'])
 for(const equipment of ['gym','dumbbells','none'])
 for(const goal of ['muscle','strength','fatloss','fitness','restart'])
 for(const duration of ['30','60','90'])
  yield {method,daysCount,level,equipment,goal,duration,...EXTRAS[(i++)%EXTRAS.length]};
}
module.exports={load,combos,EXTRAS};
