/* STEROID — générateur de programme v3 (déterministe : mêmes réponses → même cycle).
 * Chaque réponse du questionnaire change quelque chose et laisse une raison lisible (« Pourquoi ce programme »).
 * Conception : docs/superpowers/specs/2026-12-07-generateur-v3-design.md
 * Dépend de SteroidCatalogue (exercices étiquetés) et de NolsEngine (gabarits, durée estimée, choix des jours). */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SteroidBuilder=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const Cat=()=>globalThis.SteroidCatalogue,Eng=()=>globalThis.NolsEngine;
const ENGINE_VERSION='v3.0';
const VOLUME={beginner:[6,8],intermediate:[8,12],advanced:[10,16]};
const GROUPS=['Pectoraux','Dos','Jambes','Épaules','Bras','Abdominaux'];
const BIG=['Pectoraux','Dos','Jambes'];
const MUSCLE_PATTERNS={Pectoraux:['pushH','chestIso'],Dos:['pullH','pullV'],Jambes:['squat','hinge','quadIso','hamIso'],Épaules:['side','pushV','rear'],Bras:['biceps','triceps'],Abdominaux:['core']};
const FAMILY={pushH:'push',chestIso:'push',pushV:'push',side:'push',triceps:'push',pullH:'pull',pullV:'pull',rear:'pull',biceps:'pull',squat:'legs',hinge:'legs',quadIso:'legs',hamIso:'legs',calves:'legs',core:'core'};
// Mouvement de remplacement quand le matériel ne permet pas le mouvement prévu (aucun : on saute).
const FALLBACK={pullV:'pullH',rear:'pullH',chestIso:'pushH',pushV:'pushH',side:'pushV',biceps:'pullH',triceps:'pushH',quadIso:'squat',hamIso:'hinge'};
const ZONE_LABEL={epaules:'les épaules',genoux:'les genoux',dos:'le bas du dos',poignets:'les poignets'};
const METHOD_LABEL={fullbody:'full body (corps entier)',upperlower:'haut / bas du corps',ppl:'poussée / tirage / jambes',split:'split musculaire',hybrid:'hybride'};
const DAY_NAMES=['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'];
const REPS={
 strength:{base:['4–6','5–8','6–8'],fin:['8–12','10–12','10–15']},
 muscle:{base:['6–10','8–12','10–12'],fin:['10–15','12–15','12–20']},
 fatloss:{base:['8–12','10–12','10–15'],fin:['12–15','12–20','10–15']},
 fitness:{base:['8–12','10–15','12–15'],fin:['10–15','12–20','12–15']},
 restart:{base:['10–12','10–15','8–12'],fin:['12–15','10–15','12–20']}
};
const num=v=>{const n=Number(v);return Number.isFinite(n)?n:null};
const list=v=>Array.isArray(v)?v:[];
// Plus de deux priorités (anciennes réponses) : tout cocher revient à ne rien prioriser (même règle que le v2).
const priorities=a=>{const p=list(a.priority);return p.length>2?[]:p};

// ---------- 1. Profil → besoins ----------
function needs(a={}){
 const causes=[];let recovery=0;
 if(a.sleep==='under6'){recovery--;causes.push('sommeil court')}
 if(a.sleep==='over8')recovery++;
 if(a.job==='physical'){recovery--;causes.push('travail physique')}
 if(a.activity==='high'){recovery--;causes.push('journées très actives')}
 const age=num(a.age);
 if(age!=null&&age>=50){recovery--;causes.push('âge')}
 if(age!=null&&age>=65)recovery--;
 recovery=Math.max(-2,Math.min(1,recovery));
 const levels=['beginner','intermediate','advanced'];
 let level=levels.includes(a.level)?a.level:'intermediate';
 const lowered=String(a.currentSessions)==='0'&&level!=='beginner';
 if(lowered)level=levels[levels.indexOf(level)-1];
 const h=num(a.height),w=num(a.weight);
 const bmi=h&&w&&h>=100&&w>=30?Math.round(w/((h/100)**2)*10)/10:null;
 const n=Math.max(2,Math.min(6,Number(a.daysCount)||3)),duration=Math.max(20,Number(a.duration)||60);
 return {recovery,causes,level,lowered,bmi,lowImpact:bmi!=null&&bmi>=30,days:n,duration,minutes:n*duration};
}

// ---------- 2. Cibles de volume (séries par semaine) ----------
function targets(nd,a={}){
 const [lo,hi]=VOLUME[nd.level],light=nd.recovery<=-1||a.feedback?.volume===-1;
 const prio=priorities(a),out={};
 for(const g of GROUPS){
  const big=!['Bras','Abdominaux'].includes(g);
  let t=big?(light?lo:Math.round((lo+hi)/2)):Math.ceil(lo/2);
  if(prio.includes(g))t=Math.min(hi,Math.round((big?t:lo)*1.3));
  out[g]=t;
 }
 return out;
}

// ---------- Gabarits de séances (boucle de séances, une par jour d'entraînement) ----------
const FB=[['squat','pushH','pullH','hinge','pushV','core','biceps','calves'],['hinge','pullV','pushH','squat','side','core','triceps','hamIso'],['squat','pullH','pushV','hinge','pushH','core','biceps','calves']];
function templates(method,n){
 const P=Eng().plans,t=(title,patterns)=>({title,patterns:[...patterns]});
 if(method==='fullbody')return Array.from({length:n},(_,i)=>t('Full body',FB[i%3]));
 if(method==='upperlower'){const k=n>=4?4:2;return P.upperlower.slice(0,k).map((p,i)=>t(i%2?'Lower':'Upper',p))}
 if(method==='ppl'){const k=n>=6?6:3;return P.ppl.slice(0,k).map((p,i)=>t(['Push','Pull','Legs'][i%3],p))}
 if(method==='split'){
  if(n===2)return [t('Pectoraux + dos',['pushH','pullH','squat','chestIso','biceps','core']),t('Jambes + épaules',['hinge','pullV','pushV','hamIso','side','triceps'])];
  if(n===3)return [t('Pectoraux + dos',['pushH','pullH','chestIso','biceps','core']),t('Jambes',['squat','hinge','quadIso','hamIso','calves']),t('Épaules + bras',['pushV','pullV','side','triceps','rear'])];
  return P.split.slice(0,n).map((p,i)=>t(['Pectoraux','Dos','Jambes','Épaules','Upper','Lower'][i],p));
 }
 if(n===2)return [t('Full body dominante haut',FB[0]),t('Full body dominante bas',FB[1])];
 if(n===3)return [t('Upper',P.upperlower[0]),t('Lower',P.upperlower[1]),t('Full body',FB[2])];
 return P.hybrid.slice(0,n).map((p,i)=>t(['Push','Pull','Legs','Upper','Lower','Full body'][i],p));
}
function methodsFor(n){return n<=3?['fullbody','upperlower','ppl']:n===4?['upperlower','fullbody','split']:n===5?['hybrid','ppl','split','upperlower']:['ppl','split','upperlower']}
function maxMoves(method,d){return method==='fullbody'?(d<=30?5:d<=45?6:d>=75?8:7):(d<=30?3:d<=45?4:d>=75?7:6)}

// ---------- Exercices évités ----------
function avoidance(a={}){
 const C=Cat(),keys=new Set(list(a.avoidKeys).filter(k=>C.byKey(k))),texts=[];
 for(const raw of String(a.avoid||'').split(/[,;\n]+/).map(x=>x.trim()).filter(x=>x.length>=3)){
  const hit=C.resolveName(raw);if(hit)keys.add(hit.key);else texts.push(C.normalize(raw));
 }
 return {keys,texts,banned:e=>keys.has(e.key)||texts.some(t=>C.normalize(e.name).includes(t))};
}

// ---------- 5. Choix d'un exercice par score ----------
function candidates(pattern,ctx,used){
 const C=Cat();
 const pool=C.CATALOGUE.filter(e=>e.pattern===pattern&&C.available(e,{equipment:ctx.equipment,gear:ctx.gear})&&!ctx.avoid.banned(e)&&!used.has(e.key));
 const safe=pool.filter(e=>!e.stress.some(z=>ctx.zones.includes(z)));
 return {pool:safe.length?safe:pool,conflict:!safe.length};
}
function score(e,ctx,conflict){
 let s=0;
 if(conflict&&e.stress.some(z=>ctx.zones.includes(z)))s-=5;
 if(ctx.equipment==='gym'&&e.equipment.includes('gym'))s+=3;
 if(ctx.needs.level==='beginner'){if(e.stability==='machine'||e.stability==='guide')s+=2;if(e.stability==='libre'&&/barre/.test(e.key))s-=2}
 if(ctx.needs.recovery<=-1&&e.stability==='machine')s+=1;
 if(ctx.needs.lowImpact&&/fentes/.test(e.key))s-=2;
 if(list(ctx.feedback.avoidSoft).includes(e.key))s-=4;
 if(list(ctx.feedback.stale).includes(e.key))s-=2;
 s-=3*(ctx.weekUse.get(e.key)||0);
 return s;
}
// Zone sensible sans alternative dans le même mouvement : mouvement voisin qui la ménage (squat → hanches, etc.).
const ZONE_FALLBACK={squat:'hinge',quadIso:'hamIso',pushV:'side'};
function pick(pattern,ctx,used,sessionIndex,slot){
 for(let p=pattern,guard=0;p&&guard<3;p=FALLBACK[p],guard++){
  let {pool,conflict}=candidates(p,ctx,used);
  if(!pool.length)continue;
  if(conflict&&ZONE_FALLBACK[p]){const alt=candidates(ZONE_FALLBACK[p],ctx,used);if(alt.pool.length&&!alt.conflict)({pool,conflict}=alt)}
  const tie=e=>(Eng().stableHash(ctx.profile+'|'+sessionIndex+'|'+slot+'|'+e.key)%101)/101;
  return [...pool].sort((x,y)=>score(y,ctx,conflict)+tie(y)-(score(x,ctx,conflict)+tie(x)))[0];
 }
 return null;
}

// ---------- Paramètres d'un exercice ----------
function params(e,ctx,index,sessionIndex){
 const base=e.role==='base',goal=REPS[ctx.goal]?ctx.goal:'muscle';
 const experienced=ctx.needs.level==='advanced'&&Number(ctx.answers.currentSessions)>=3;
 let sets=base?(experienced?4:3):(experienced?3:2);
 if(ctx.needs.level==='beginner'||ctx.needs.recovery<=-1)sets=Math.max(2,sets-1);
 let reps=REPS[goal][base?'base':'fin'][(sessionIndex+index)%3];
 if(e.pattern==='core')reps=e.unit==='s'?'25–45':'12–20';
 const [repsMin,repsMax]=Eng().parseReps(reps);
 const rest=base?(goal==='strength'?150:120):e.pattern==='core'?60:75;
 return {key:e.key,name:e.name,role:e.role,muscle:e.muscle,pattern:e.pattern,sets,repsMin,repsMax,rest};
}
const rank=x=>x.pattern==='core'?2:x.role==='base'?0:1;
const minutesOf=items=>Eng().estimatedMinutes(items);

// ---------- 6. Ajustement au temps : finitions d'abord, jamais d'exercice de base retiré ----------
function fitTime(items,limit,prio=[]){
 const over=()=>minutesOf(items)>limit,isPrio=x=>prio.includes(x.muscle);
 const fins=(p=false)=>items.filter(x=>x.role!=='base'&&isPrio(x)===p);
 while(over()){
  const a=[...fins()].reverse().find(x=>x.sets>2);if(a){a.sets--;continue}
  const b=items.find(x=>x.role!=='base'&&x.rest>60);if(b){b.rest=60;continue}
  const last=fins().at(-1);if(last&&items.length>1){items.splice(items.indexOf(last),1);continue}
  const c=[...items].reverse().find(x=>x.sets>2&&!isPrio(x))||[...items].reverse().find(x=>x.sets>2);if(c){c.sets--;continue}
  const d=items.find(x=>x.rest>(limit<=30?75:90));if(d){d.rest-=15;continue}
  const e=fins(true).at(-1);if(e&&items.length>1){items.splice(items.indexOf(e),1);continue}
  break;
 }
 return items;
}

// ---------- Construction pour une méthode donnée ----------
function buildWith(method,a,nd,tg){
 const C=Cat(),n=nd.days,equipment=['gym','dumbbells','none'].includes(a.equipment)?a.equipment:'gym';
 const ctx={answers:a,needs:nd,goal:a.goal,equipment,gear:equipment==='gym'?[]:list(a.gear),zones:list(a.zones),avoid:avoidance(a),
  feedback:a.feedback||{},weekUse:new Map(),profile:[a.goal,nd.level,equipment,priorities(a).join('+'),a.age,a.job,a.sleep,a.activity].join('|')};
 const tpl=templates(method,n),cap=maxMoves(method,nd.duration),factor=n/tpl.length,prio=priorities(a);
 const sessions=tpl.map((t,i)=>{
  let patterns=[...t.patterns];
  const fam=new Set(patterns.map(x=>FAMILY[x]));
  // Priorité : ajoutée tôt dans les séances qui travaillent déjà cette famille (jamais de dos en Push).
  for(const g of prio)for(const p of MUSCLE_PATTERNS[g]||[])if(fam.has(FAMILY[p])&&!patterns.includes(p))patterns.splice(Math.min(2,patterns.length),0,p);
  const used=new Set(),items=[];
  for(let slot=0;slot<patterns.length&&items.length<cap;slot++){
   const e=pick(patterns[slot],ctx,used,i,slot);if(!e)continue;
   used.add(e.key);ctx.weekUse.set(e.key,(ctx.weekUse.get(e.key)||0)+1);
   items.push(params(e,ctx,items.length,i));
  }
  items.sort((x,y)=>rank(x)-rank(y));
  return {title:t.title,items,used};
 });
 // ---------- 4. Volume : séries ajoutées jusqu'à la cible, dans la durée ----------
 const weekly=g=>sessions.reduce((s,x)=>s+x.items.filter(e=>e.muscle===g).reduce((k,e)=>k+e.sets,0),0)*factor;
 const fits=s=>minutesOf(s.items)<=nd.duration;
 for(const g of GROUPS){
  for(let guard=0;guard<40&&weekly(g)<tg[g];guard++){
   let changed=false;
   for(const s of sessions){
    if(weekly(g)>=tg[g])break;
    const e=s.items.filter(x=>x.muscle===g&&x.sets<4).sort((x,y)=>rank(x)-rank(y)||x.sets-y.sets)[0];
    if(!e)continue;e.sets++;if(fits(s))changed=true;else e.sets--;
   }
   if(changed)continue;
   for(const s of sessions){
    if(weekly(g)>=tg[g])break;
    if(!s.items.some(x=>x.muscle===g)&&!/^Full body/.test(s.title))continue;
    const fams=new Set(s.items.map(x=>FAMILY[x.pattern])),full=/^Full body/.test(s.title);
    for(const p of MUSCLE_PATTERNS[g]){
     if(!full&&!fams.has(FAMILY[p]))continue; // jamais de triceps en Pull ni de dos en Push
     const e=pick(p,ctx,s.used,sessions.indexOf(s),s.items.length);if(!e||e.muscle!==g||(!full&&!fams.has(FAMILY[e.pattern])))continue;
     const it=params(e,ctx,s.items.length,sessions.indexOf(s));it.sets=Math.min(it.sets,3);
     s.items.push(it);
     if(fits(s)){s.used.add(e.key);changed=true;s.items.sort((x,y)=>rank(x)-rank(y));break}
     s.items.splice(s.items.indexOf(it),1);
    }
   }
   if(!changed)break;
  }
  // Au-delà du haut de la fourchette : on retire des séries de finition (2 minimum).
  const hi=VOLUME[nd.level][1];
  for(let guard=0;guard<40&&weekly(g)>hi;guard++){
   const e=sessions.flatMap(s=>s.items).filter(x=>x.muscle===g&&x.role!=='base'&&x.sets>2).sort((x,y)=>y.sets-x.sets)[0];
   if(!e)break;e.sets--;
  }
 }
 for(const s of sessions){fitTime(s.items,nd.duration,prio);s.items.sort((x,y)=>rank(x)-rank(y))}
 const freq=g=>sessions.filter(s=>s.items.some(e=>e.muscle===g)).length*factor;
 const deficit=GROUPS.reduce((d,g)=>d+Math.max(0,tg[g]-weekly(g)),0);
 return {method,sessions,freq,weekly,deficit,ctx};
}

// ---------- 3. Répartition par score ----------
function chooseMethod(nd,a={},tg=targets(nd,a)){
 const forced=a.method&&a.method!=='auto'&&METHOD_LABEL[a.method];
 if(forced)return {method:a.method,forced:true,built:buildWith(a.method,a,nd,tg)};
 let best=null;
 for(const m of methodsFor(nd.days)){
  const b=buildWith(m,a,nd,tg);
  let s=BIG.every(g=>b.freq(g)>=2)?3:0;
  s-=b.deficit/4;
  if(m==='split'&&nd.level==='beginner')s-=3;
  if(m==='ppl'&&nd.days>=6&&nd.recovery<=-1)s-=2;
  if(!best||s>best.s)best={s,method:m,built:b};
 }
 return {method:best.method,forced:false,built:best.built};
}

// ---------- 8. Cardio ----------
function cardio(nd,a={}){
 const type=a.equipment==='gym'||!a.equipment?'velo':'marche';
 if(a.goal==='fatloss')return [{type,minutes:nd.recovery<=-1?20:30,per_week:2}];
 if(a.goal==='fitness')return [{type,minutes:20,per_week:2}];
 if(a.goal==='restart')return [{type:'marche',minutes:20,per_week:1}];
 return [];
}

// ---------- 9. Explications ----------
function reasons(nd,a,choice,cardioPlan,tg){
 const r=[],add=(topic,text)=>r.push({topic,text}),b=choice.built;
 add('method',choice.forced?'Méthode '+METHOD_LABEL[choice.method]+' : ton choix.':nd.days+' séances par semaine en '+METHOD_LABEL[choice.method]+' : '+(BIG.every(g=>b.freq(g)>=2)?'chaque grand groupe musculaire travaillé au moins 2 fois par semaine.':'la répartition qui tient le mieux dans ton temps.'));
 add('time','Séances prévues pour tenir en '+nd.duration+' min.');
 if(nd.recovery<=-1)add('volume','Volume au bas de la fourchette'+(nd.causes.length?' : '+nd.causes.join(', ')+'.':'.')+' Tu récupères mieux, tu progresses mieux.');
 else if(nd.recovery>=1)add('volume','Bon sommeil : volume au milieu de la fourchette de ton niveau.');
 if(nd.lowered)add('level','Pas de séance en ce moment : on repart un cran plus bas pour reprendre le rythme.');
 if(nd.level==='beginner')add('level','Débutant : plus de machines et de poulies, plus faciles à maîtriser.');
 for(const g of priorities(a))if(tg[g]&&b.weekly(g)>0)add('priority',g+' en priorité : '+Math.round(b.weekly(g))+' séries par semaine.');
 const zones=list(a.zones).filter(z=>ZONE_LABEL[z]);
 if(zones.length)add('zones','Exercices qui sollicitent fortement '+zones.map(z=>ZONE_LABEL[z]).join(', ')+' écartés quand une autre option existe. En cas de douleur, demande l’avis d’un professionnel.');
 else if(a.limitations==='yes')add('zones','Tu as signalé une douleur ou une limitation : vérifie les mouvements avec un professionnel.');
 const av=b.ctx.avoid;if(av.keys.size||av.texts.length)add('avoid','Les exercices que tu as demandé d’éviter ne sont pas dans le programme.');
 if(nd.lowImpact)add('impact','Mouvements doux pour les articulations privilégiés.');
 if(a.equipment&&a.equipment!=='gym'&&list(a.gear).length)add('gear','Exercices choisis avec ton matériel : '+list(a.gear).map(g=>({banc:'banc','barre-traction':'barre de traction',elastiques:'élastiques'}[g])).filter(Boolean).join(', ')+'.');
 const fb=a.feedback||{};
 if(list(fb.avoidSoft).length)add('feedback','Exercices souvent remplacés au dernier cycle : mis de côté quand une autre option existe.');
 if(list(fb.stale).length)add('feedback','Exercices qui stagnaient : une variante passe devant pour relancer la progression.');
 if(fb.volume===-1)add('feedback','Un peu moins de séries : beaucoup de séries notées « Dur » au dernier cycle.');
 for(const c of cardioPlan)add('cardio','Cardio : '+c.per_week+' × '+c.minutes+' min de '+(c.type==='velo'?'vélo':'marche')+' par semaine, pour ton objectif.');
 return r;
}

// ---------- Cycle complet ----------
function buildCycle(p={}){
 const a=JSON.parse(JSON.stringify(p||{}));
 const nd=needs(a),tg=targets(nd,a),E=Eng();
 const chosen=list(a.days).length?E.selectTrainingDays(a.days,nd.days):null;
 const choice=chooseMethod(nd,a,tg);
 const counts={},seen={};
 for(const s of choice.built.sessions)counts[s.title]=(counts[s.title]||0)+1;
 const sessions=choice.built.sessions.filter(s=>s.items.length).map((s,i)=>{
  seen[s.title]=(seen[s.title]||0)+1;
  const title=counts[s.title]>1?s.title+' '+String.fromCharCode(64+seen[s.title]):s.title;
  const exercises=s.items.map(({muscle,pattern,...e})=>e);
  return {position:i,code:String.fromCharCode(65+i),title,focus:[...new Set(s.items.map(e=>e.muscle))],exercises};
 });
 if(!sessions.length)throw Error('Aucun exercice compatible avec tes contraintes. Modifie les exercices à éviter ou ton matériel.');
 const cardioPlan=cardio(nd,a);
 return {engineVersion:ENGINE_VERSION,method:choice.method,weeks:6,sessionsPerWeek:nd.days,preferredDays:chosen,answers:a,sessions,
  cardio:cardioPlan,reasons:reasons(nd,a,choice,cardioPlan,tg)};
}
function explain(answers){try{return buildCycle(answers).reasons}catch{return []}}

return {ENGINE_VERSION,VOLUME,GROUPS,needs,targets,templates,methodsFor,chooseMethod,cardio,fitTime,buildCycle,explain,DAY_NAMES};
});
