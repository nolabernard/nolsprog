// Page Progrès (résumé) : volume par semaine, exercices à relancer, écran « Résumé » et détail par muscle.
const assert=require('assert');
const H=require('../v2-history.js');
const DAY=864e5,now=Date.parse('2026-12-07T10:00:00');
const ws=[],logs=[];let id=0;
function session(daysAgo,sets){const w={id:'w'+(++id),status:'completed',started_at:new Date(now-daysAgo*DAY).toISOString(),ended_at:new Date(now-daysAgo*DAY+3600e3).toISOString()};ws.push(w);
 sets.forEach(([key,weight,reps],i)=>logs.push({workout_id:w.id,workout_exercise_id:w.id+key,exercise_key:key,set_number:i+1,weight,reps,completed:true}))}
// Presse : progresse. Élévations : 10 × 12 trois fois (à relancer). Gainage (sans charge) : jamais de volume.
session(20,[['presse-a-cuisses',140,8],['elevations-laterales-halteres',10,12],['gainage',null,40]]);
session(13,[['presse-a-cuisses',150,8],['elevations-laterales-halteres',10,12]]);
session(6,[['presse-a-cuisses',160,8],['elevations-laterales-halteres',10,11]]);
session(0,[['presse-a-cuisses',160,8]]);
ws.push({id:'x',status:'abandoned',started_at:new Date(now).toISOString()});logs.push({workout_id:'x',exercise_key:'presse-a-cuisses',weight:500,reps:10,completed:true});
const v=H.weeklyVolume(logs,ws,now,6);
assert.equal(v.length,6);assert.equal(v.at(-1).week,H.weekOf(now));
assert.equal(v.at(-1).volume,1280,'cette semaine : 160 × 8 (séance abandonnée exclue)');
assert.equal(v.at(-2).volume,160*8+10*11);
assert.equal(v[0].volume,0);
const st=H.stalled(logs,ws,now);
assert.deepEqual(st.map(x=>x.key),['elevations-laterales-halteres']);assert.equal(st[0].best.weight,10);
assert(!H.stalled(logs,ws,now+30*DAY).length,'plus travaillé depuis 3 semaines : pas à relancer');
console.log('progrès (calculs) : ok');
