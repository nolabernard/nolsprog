/* STEROID V2 — bilan de fin de cycle.
 * Constats fondés uniquement sur les séances réellement faites dans le cycle ; recommandation expliquée, jamais appliquée seule.
 * Le cycle suivant part de la photographie du cycle en cours + les réponses actualisées ; il n'est activé qu'après validation. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SteroidReview=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const H=()=>globalThis.SteroidHistory,Cat=()=>globalThis.SteroidCatalogue;
const DAY=24*3600e3;
const fr=n=>Number(Number(n).toFixed(2)).toLocaleString('fr-FR');
const nameOf=(key,ux=[])=>Cat()?.byKey(key)?.name||ux.find(u=>u.key===key)?.name||'Exercice';
const plural=(n,one,many)=>n+' '+(n>1?many:one);

function planned(cycle){return (cycle?.weeks||6)*(cycle?.sessions_per_week||1)}
function mine(cycle,workouts){return (workouts||[]).filter(w=>w.cycle_id===cycle?.id&&w.status==='completed')}
// Début de la semaine (lundi 0 h) qui suit la dernière semaine du cycle.
function endOf(cycle){const t=Date.parse(cycle?.started_at);if(!Number.isFinite(t))return null;const d=new Date(t);const mon=new Date(d.getFullYear(),d.getMonth(),d.getDate()-((d.getDay()+6)%7));return new Date(mon.getFullYear(),mon.getMonth(),mon.getDate()+7*(cycle.weeks||6)).getTime()}
// Bilan proposé quand les séances prévues sont faites, ou dès la fin de la dernière semaine du cycle.
function due(cycle,workouts,now){
 if(!cycle)return false;
 if(mine(cycle,workouts).length>=planned(cycle))return true;
 const e=endOf(cycle);return e!=null&&now>=e;
}
// Bilan accessible pendant la dernière semaine (ou dès qu'il est dû) ; avant, il n'aurait pas de sens.
function available(cycle,workouts,now){const e=endOf(cycle);return due(cycle,workouts,now)||(e!=null&&now>=e-7*DAY)}
// Méthodes adaptées au nombre de séances (même logique que le générateur).
function methodsFor(n){n=Number(n)||3;return n<=3?['fullbody','upperlower','ppl']:n===4?['upperlower','fullbody','split']:n===5?['hybrid','ppl','split','upperlower']:['ppl','split','upperlower']}

function review(cycle,workouts,setLogs,userExercises=[],now=Date.now()){
 const ws=mine(cycle,workouts),ids=new Set(ws.map(w=>w.id)),logs=(setLogs||[]).filter(r=>ids.has(r.workout_id));
 const done=ws.length,plan=planned(cycle),weeks=Math.max(1,Math.ceil((now-Date.parse(cycle.started_at))/(7*DAY))||1);
 const regularity=plan?done/plan:0;
 // Évolution par clé : première et dernière séance du cycle (au moins deux séances).
 const keys=[...new Set(logs.filter(r=>r.completed).map(r=>r.exercise_key))],evolutions=[];
 for(const key of keys){
  const e=H().exercise(key,logs,ws).entries;if(e.length<2)continue;
  const a=e.at(-1).best,b=e[0].best;if(!a||!b)continue;
  const weight=a.weight!=null&&b.weight!=null?Number((b.weight-a.weight).toFixed(2)):null,reps=b.reps-a.reps;
  evolutions.push({key,sessions:e.length,from:a,to:b,weight,reps,progress:weight!=null?(weight>0||(weight===0&&reps>0)):reps>0});
 }
 const up=evolutions.filter(e=>e.progress),share=evolutions.length?up.length/evolutions.length:0;
 const rpes=[];const seen=new Set();for(const r of logs){const k=r.workout_id+'|'+(r.workout_exercise_id||r.exercise_key);if(r.rpe!=null&&!seen.has(k)){seen.add(k);rpes.push(Number(r.rpe))}}
 const rpe=rpes.length?Math.round(rpes.reduce((a,b)=>a+b,0)/rpes.length*10)/10:null;
 const subs={};const subSeen=new Set();for(const r of logs){const k=r.workout_id+'|'+r.exercise_key;if(r.completed&&r.substituted_from_key&&!subSeen.has(k)){subSeen.add(k);subs[r.substituted_from_key]=(subs[r.substituted_from_key]||0)+1}}

 const strengths=[],improve=[];
 if(regularity>=0.75)strengths.push('Régularité : '+plural(done,'séance','séances')+' sur '+plan+' prévues.');
 else if(regularity>=0.6)strengths.push('Régularité correcte : '+plural(done,'séance','séances')+' sur '+plan+' prévues.');
 else improve.push(plural(done,'séance','séances')+' sur '+plan+' prévues : un rythme plus léger t’aidera à tenir.');
 const best=[...up].sort((x,y)=>(y.weight??0)-(x.weight??0)||y.reps-x.reps).slice(0,3);
 for(const e of best)strengths.push(nameOf(e.key,userExercises)+' : '+(e.weight?'+'+fr(e.weight)+' kg':'+'+plural(e.reps,'répétition','répétitions'))+' depuis le début du cycle.');
 const flat=evolutions.filter(e=>!e.progress&&e.sessions>=3).slice(0,3);
 if(flat.length)improve.push('Pas de progrès mesuré sur '+flat.map(e=>nameOf(e.key,userExercises)).join(', ')+'.');
 for(const [k,n] of Object.entries(subs).sort((a,b)=>b[1]-a[1]).slice(0,2))if(n>=2)improve.push(nameOf(k,userExercises)+' a été remplacé '+n+' fois : on peut le changer dans le prochain cycle.');
 // Ressenti par série (Facile / Correct / Dur) : part des séries notées « Dur ».
 const rated=logs.filter(r=>r.completed&&r.rir!=null),hard=rated.length?Math.round(rated.filter(r=>Number(r.rir)===0).length/rated.length*100):null;
 if(hard!=null&&hard>=40)improve.push(hard+' % de tes séries notées « Dur » : garde 1 à 2 répétitions en réserve.');

 const snap=cycle.answers_snapshot||{},n=Number(snap.daysCount||cycle.sessions_per_week||3);
 let recommendation;
 if(regularity<0.6&&n>2)recommendation={code:'adjust',title:'Alléger le rythme',text:'Tu as fait '+plural(done,'séance','séances')+' sur '+plan+'. Passe à '+(n-1)+' séances par semaine, même méthode : mieux vaut un programme que tu tiens.',changes:{daysCount:String(n-1)}};
 else if(regularity<0.6)recommendation={code:'adjust',title:'Rythme léger',text:'Tu as fait '+plural(done,'séance','séances')+' sur '+plan+'. Reste sur 2 séances par semaine, quitte à les raccourcir : la régularité compte plus que la durée.',changes:{daysCount:'2'}};
 else if(evolutions.length>=2&&share<0.3){
  const alt=methodsFor(n).find(m=>m!==cycle.method)||cycle.method;
  recommendation={code:'change',title:'Changer de méthode',text:'Tu as été régulier mais tes charges stagnent. Une nouvelle méthode relance la progression.',changes:{method:alt}};
 }
 else recommendation={code:'keep',title:'Garder la méthode',text:share>=0.5?'Régulier et en progrès : on garde la même méthode pour un nouveau cycle.':'Bonne régularité : on garde la méthode et on vise la progression sur les exercices qui stagnent.',changes:{}};
 // Générateur v3 : ce que le cycle suivant change à partir des vraies séances (jamais appliqué sans validation).
 const avoidSoft=Object.entries(subs).filter(([,c])=>c>=2).map(([k])=>k).sort();
 const stale=evolutions.filter(e=>!e.progress&&e.sessions>=3).map(e=>e.key).filter(k=>!avoidSoft.includes(k)).sort();
 const feedback={avoidSoft,stale,volume:hard!=null&&hard>=40?-1:0},changes=[];
 for(const k of avoidSoft)changes.push(nameOf(k,userExercises)+' : remplacé '+subs[k]+' fois, un autre exercice prend sa place.');
 for(const k of stale)changes.push(nameOf(k,userExercises)+' : sans progrès, une variante passe devant.');
 if(feedback.volume)changes.push('Un peu moins de séries : beaucoup de séries notées « Dur ».');
 return {done,planned:plan,weeks,regularity,evolutions,strengths,improve,rpe,hard,recommendation,feedback,changes};
}

// Réponses du cycle suivant : photographie du cycle en cours + changements. Le cycle en cours n'est jamais modifié.
// Photographie vide (cycle repris de la V1) : on part des réponses du profil, sinon des valeurs par défaut du générateur.
function nextAnswers(cycle,changes={},fallback={}){
 const snap=cycle?.answers_snapshot&&Object.keys(cycle.answers_snapshot).length?cycle.answers_snapshot:{...fallback,daysCount:String(Math.min(6,Math.max(2,cycle?.sessions_per_week||Number(fallback.daysCount)||3)))};
 const a={...JSON.parse(JSON.stringify(snap)),...changes};
 const n=Number(a.daysCount)||3;
 if(a.planMode==='free')a.days=[];
 else if(!Array.isArray(a.days)||a.days.length<n)a.days=[];
 return a;
}

return {due,available,endOf,review,methodsFor,nextAnswers,planned};
});
