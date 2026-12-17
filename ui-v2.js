/* STEROID V2 — écrans P1 « Guidé » (accueil, séance, machine prise, fin, progrès, choix d'exercice).
 * Fonctions pures : données en entrée, HTML échappé en sortie. Aucun état, aucun DOM.
 * Les actions passent par data-action="v2-…" ; app.js les branche. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SteroidUI=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const Cat=()=>globalThis.SteroidCatalogue;
// Façon de mesurer un exercice (catalogue : measureOf) : cardio (minutes), hold (secondes), reps (sans charge), load (charge × rép.).
const kindOf=(key,ux=[])=>globalThis.SteroidCatalogue?.measureOf?globalThis.SteroidCatalogue.measureOf(key,ux):'load';
const timed=(key,ux)=>kindOf(key,ux)==='hold';
const unit=(key,ux)=>({hold:' s',cardio:' min'})[kindOf(key,ux)]||' rép.';
// Durée prévue d'un cardio (minutes) : reps_min ; ancien réglage « 1 rép. + repos de 40 min » : le repos donne la durée.
const cardioMin=p=>{const r=Number(p?.reps_min)||0,rest=Number(p?.rest_seconds)||0;return r>=5?Math.round(r):rest>=300?Math.round(rest/60):20};
const km=v=>v==null?'':Number(v).toLocaleString('fr-FR',{maximumFractionDigits:2})+' km';
const nameOf=(key,ux=[])=>Cat()?.byKey(key)?.name||ux.find(u=>u.key===key)?.name||'Exercice';
const kg=v=>v==null?'—':Number(v).toLocaleString('fr-FR',{maximumFractionDigits:2});
const clock=sec=>{sec=Math.max(0,Math.round(sec||0));const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60,p=n=>String(n).padStart(2,'0');return h?h+':'+p(m)+':'+p(s):p(m)+':'+p(s)};
const restText=sec=>{sec=Number(sec)||0;if(sec<60)return sec+' s';const m=Math.floor(sec/60),s=sec%60;return m+' min'+(s?' '+s:'')};
// Réglages d'un exercice du programme : séries, répétitions (ou secondes), repos. Les valeurs actuelles restent toujours proposées.
const REPS_PRESETS=[[4,6],[5,8],[6,8],[6,10],[8,10],[8,12],[10,12],[10,15],[12,15],[12,20],[15,20],[20,30]],SECS_PRESETS=[[20,30],[30,45],[30,60],[45,60],[60,90]],REST_PRESETS=[30,45,60,75,90,120,150,180,240,300];
const MIN_PRESETS=[5,10,15,20,25,30,40,45,60,75,90];
function progParams(e,ux=[]){
 if(kindOf(e.exercise_key,ux)==='cardio'){
  // Cardio : des blocs et une durée en minutes (pas de répétitions ni de repos).
  const m=cardioMin(e),id=esc(e.id),all=MIN_PRESETS.includes(m)?MIN_PRESETS:[...MIN_PRESETS,m].sort((a,b)=>a-b);
  return '<div class="v2-prog-params">'
   +'<label>Blocs<select class="v2-select" data-v2-sets="'+id+'">'+[1,2,3,4].map(n=>'<option '+(n===Number(e.sets)?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'
   +'<label>Minutes<select class="v2-select" data-v2-reps="'+id+'" aria-label="Minutes">'+all.map(n=>'<option value="'+n+'-'+n+'"'+(n===m?' selected':'')+'>'+n+'</option>').join('')+'</select></label></div>';
 }
 const tm=timed(e.exercise_key),cur=[Number(e.reps_min)||0,Number(e.reps_max)||0],id=esc(e.id);
 const pre=tm?SECS_PRESETS:REPS_PRESETS,all=pre.some(r=>r[0]===cur[0]&&r[1]===cur[1])||!cur[0]?pre:[...pre,cur].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const rest=Number(e.rest_seconds)||0,rs=REST_PRESETS.includes(rest)||!rest?REST_PRESETS:[...REST_PRESETS,rest].sort((a,b)=>a-b);
 const label=(t,sel)=>'<label>'+t+sel+'</label>';
 return '<div class="v2-prog-params">'
  +label('Séries','<select class="v2-select" data-v2-sets="'+id+'">'+[1,2,3,4,5,6].map(n=>'<option '+(n===Number(e.sets)?'selected':'')+'>'+n+'</option>').join('')+'</select>')
  +label(tm?'Secondes':'Répétitions','<select class="v2-select" data-v2-reps="'+id+'" aria-label="'+(tm?'Secondes':'Répétitions')+'">'+all.map(r=>'<option value="'+r[0]+'-'+r[1]+'"'+(r[0]===cur[0]&&r[1]===cur[1]?' selected':'')+'>'+(r[0]===r[1]?r[0]:r[0]+' à '+r[1])+'</option>').join('')+'</select>')
  +label('Repos','<select class="v2-select" data-v2-rest="'+id+'" aria-label="Repos">'+rs.map(n=>'<option value="'+n+'"'+(n===rest?' selected':'')+'>'+restText(n)+'</option>').join('')+'</select>')
  +'</div>';
}
const reps=(a,b)=>a===b?String(a):a+' à '+b;
const plural=(n,one,many)=>n+' '+(n>1?many:one);
const P={play:'<path d="M8 5v14l11-7z"/>',pause:'<path d="M8 5v14M16 5v14"/>',check:'<path d="m5 12 5 5L20 7"/>',swap:'<path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 close:'<path d="M6 6l12 12M18 6 6 18"/>',more:'<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',left:'<path d="m15 18-6-6 6-6"/>',right:'<path d="m9 18 6-6-6-6"/>',up:'<path d="m6 15 6-6 6 6"/>',down:'<path d="m6 9 6 6 6-6"/>',
 later:'<path d="M12 8v4l3 2"/><path d="M3.05 11a9 9 0 1 1 .5 4"/><path d="M3 4v7h7"/>',skip:'<path d="m5 4 10 8-10 8z"/><path d="M19 5v14"/>',coach:'<path d="M12 3a7 7 0 0 0-4 12.7V19h8v-3.3A7 7 0 0 0 12 3z"/><path d="M10 22h4"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',plus:'<path d="M12 5v14M5 12h14"/>',flame:'<path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3-1-3 0-6 1-9z"/>',share:'<path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6h14v-6"/>',minus:'<path d="M5 12h14"/>',sound:'<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>',mute:'<path d="M4 9v6h4l5 4V5L8 9z"/><path d="m17 9 5 6M22 9l-5 6"/>',trophy:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>'};
const icon=(n,cls='v2-ic')=>'<svg class="'+cls+'" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+P[n]+'</svg>';
const ordered=w=>[...(w?.exercises||[])].sort((a,b)=>a.position-b.position);
const totalSets=s=>(s?.exercises||[]).reduce((n,e)=>n+(Number(e.sets)||0),0);

// Anneau de l'accueil : séances faites cette semaine sur l'objectif (ex. 5/6), lisible sans explication.
// Sans objectif hebdomadaire connu : avancée du cycle en %.
function ring(value,week=null){
 const r=26,c=2*Math.PI*r;
 const goal=Number(week?.goal)||0,done=Math.max(0,Number(week?.done)||0);
 const frac=goal?Math.min(1,done/goal):Math.max(0,Math.min(1,value||0)),pct=Math.round(frac*100);
 const label=goal?plural(done,'séance faite','séances faites')+' sur '+goal+' cette semaine':'Avancée du cycle : '+pct+' %';
 const text=goal?'<b class="v2-ring-frac">'+Math.min(done,goal)+'<small>/'+goal+(done>goal?' +'+(done-goal):'')+'</small></b>':'<b>'+pct+'<small>%</small></b>';
 return '<div class="v2-ring-wrap"><div class="v2-ring'+(goal&&done>=goal?' is-full':'')+'" role="img" aria-label="'+esc(label)+'"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="'+r+'" class="v2-ring-track"/>'+(pct?'<circle cx="32" cy="32" r="'+r+'" class="v2-ring-value" stroke-dasharray="'+(c*pct/100).toFixed(1)+' '+c.toFixed(1)+'"/>':'')+'</svg>'+text+'</div>'+(goal?'<span class="v2-ring-cap" aria-hidden="true">cette semaine</span>':'')+'</div>';
}

const DAYS=['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'],DAY1=['L','M','M','J','V','S','D'];
const CARDIO=[['marche','Marche'],['course','Course'],['velo','Vélo'],['elliptique','Elliptique'],['rameur','Rameur'],['natation','Natation'],['escaliers','Escaliers'],['autre','Autre']];
const cardioName=t=>(CARDIO.find(c=>c[0]===t)||[0,'Cardio'])[1];
function rhythmHTML(r){
 if(!r)return '';
 if(r.mode==='free')return '<p class="v2-muted">'+r.goal+' séance'+(r.goal>1?'s':'')+' par semaine, quand tu veux.</p>';
 const today=r.todayPlanned?r.nextDay:-1;
 return '<div class="v2-days" role="img" aria-label="Tes jours : '+r.days.map(d=>DAYS[d]).join(', ')+'">'+DAY1.map((l,i)=>'<span class="'+(r.days.includes(i)?'is-on':'')+(i===today?' is-today':'')+'">'+l+'</span>').join('')+'</div>'
  +'<p class="v2-muted">'+(r.todayPlanned?'Aujourd’hui fait partie de tes jours.':'Prochain jour conseillé : '+DAYS[r.nextDay]+'.')+' Rien n’est bloqué : tu t’entraînes quand tu peux.</p>';
}
function cardioHTML(c){
 if(!c)return '';
 return '<div class="v2-cardio-line">'+(c.target?'<p><b>Cardio : '+Number(c.minutes)+' / '+Number(c.target)+' min cette semaine</b></p>':c.minutes?'<p><b>Cardio : '+Number(c.minutes)+' min cette semaine</b></p>':'')+'<button type="button" class="v2-link" data-action="v2-cardio-open">'+icon('plus','v2-ic v2-ic--sm')+'Noter du cardio</button></div>';
}
// Noter du cardio, ou modifier / supprimer une activité déjà enregistrée (edit = la ligne existante).
function cardioSheet({workoutId='',edit=null}={}){
 const title=edit?'Modifier le cardio':'Noter du cardio',type=edit?.type||CARDIO[0][0];
 return '<div class="v2-sheet-wrap"><button type="button" class="v2-veil" data-action="v2-close-sheet" aria-label="Fermer"></button><section class="v2-sheet" role="dialog" aria-modal="true" aria-label="'+title+'"><button type="button" class="v2-grab" data-action="v2-close-sheet" aria-label="Fermer (ou fais glisser vers le bas)"><i></i></button><h2>'+title+'</h2>'
  +'<form class="v2-create" data-v2-cardio><input type="hidden" name="workout" value="'+esc(edit?edit.workout_id||'':workoutId)+'">'+(edit?'<input type="hidden" name="id" value="'+esc(edit.id)+'">':'')+'<fieldset class="v2-types"><legend class="v2-sheet-label">Activité</legend>'
  +CARDIO.map(([v,t])=>'<label><input type="radio" name="type" value="'+v+'" '+(v===type?'checked':'')+'><span>'+t+'</span></label>').join('')+'</fieldset>'
  +'<label class="v2-field-label">Durée (minutes)<input name="minutes" type="number" inputmode="numeric" min="1" max="600" required value="'+(edit?Number(edit.minutes):30)+'"></label>'
  +'<button type="submit" class="v2-btn">'+(edit?'Enregistrer la modification':'Enregistrer le cardio')+'</button></form>'
  +(edit?'<button type="button" class="v2-btn v2-btn--ghost v2-danger" data-action="v2-cardio-delete" data-id="'+esc(edit.id)+'">Supprimer cette activité</button>':'')+'</section></div>';
}
// Barre d'avancée du programme, en haut de l'accueil et de Programme.
function cycleBar(st){
 if(!st)return '';
 return '<div class="v2-cyclebar" role="group" aria-label="Avancée du programme : semaine '+st.week+' sur '+st.weeks+', '+st.done+' séances faites sur '+st.total+'"><div class="v2-cyclebar-top"><span><b>Programme</b> · semaine '+st.week+' sur '+st.weeks+'</span><b>'+st.pct+' %</b></div><div class="v2-cyclebar-track" aria-hidden="true"><i style="width:'+st.pct+'%"></i></div><p class="v2-cyclebar-foot">'+plural(st.done,'séance faite','séances faites')+' sur '+st.total+'</p></div>';
}
function home({next,nextTraining=null,hasHistory=false,cycle,progress=0,minutes,firstName,dateText,weekLine,record,building=false,active=null,retry=false,rhythm=null,cardio=null,last=null,deload=false,week=null,cycleStatus=null,view=null,stats=null}={}){
 const head='<header class="v2-home-head"><div>'+(dateText?'<p class="v2-date">'+esc(dateText)+'</p>':'')+'<h1 class="v2-hello">'+esc(firstName?'Salut '+firstName:'Salut')+'</h1></div></header>';
 const bar=cycleBar(cycleStatus);
 if(!cycle||!next)return '<section class="v2-home">'+head+'<div class="v2-card v2-empty">'+(retry?'<h2>Programme indisponible</h2><p>Impossible de joindre ton compte. Vérifie ta connexion.</p>':'<h2>Ton programme t’attend</h2><p>Je prépare ta suite de séances à partir de tes réponses.</p>')+'<button type="button" class="v2-btn" data-action="v2-build" '+(building?'disabled':'')+'>'+(building?'Préparation…':retry?'Réessayer':'Préparer mon programme')+'</button></div></section>';
 const s=next.session,count=(s.exercises||[]).length;
 if(active)return '<section class="v2-home">'+head+bar+'<section class="v2-next" aria-label="Séance en cours"><p class="v2-next-kicker">Séance en cours</p><h2 class="v2-next-title">'+esc(active.title)+'</h2><p>'+active.done+' / '+plural(active.total,'série validée','séries validées')+'</p><button type="button" class="v2-btn v2-btn--light v2-btn--big" data-action="v2-back">'+icon('play')+'Reprendre la séance</button></section></section>';
 const wk=view?{done:view.done,goal:view.goal}:week;
 const extras=()=>(view?weekSection(view,cardio):(weekLine||record||rhythm||cardio)?weekCard({weekLine,record,rhythm,cardio}):'')+(view?tiles(view,stats):'')+(last&&!(next.reason==='tomorrow'&&next.today&&last.id===next.today.id)?lastCard(last):'');
 if(next.reason==='tomorrow'){
  // Séance du jour faite ou passée : repos, la suivante attend demain. Pas de bouton Démarrer.
  const t=next.today,skipped=t.status==='skipped';
  let rest='<section class="v2-home">'+head+bar+'<section class="v2-next v2-next--rest" aria-label="Aujourd’hui"><div class="v2-next-top"><div><p class="v2-next-kicker">'+(skipped?'Séance passée aujourd’hui':'Séance faite aujourd’hui')+'</p><h2 class="v2-next-title">'+esc(t.title)+'</h2></div>'+ring(progress,wk)+'</div>'
   +'<p class="v2-next-after">'+icon('clock','v2-ic v2-ic--sm')+(nextTraining&&nextTraining.offset>1?'<span class="v2-next-rest">Repos demain.</span> <span class="v2-next-rest">Prochaine : <b class="v2-nowrap">'+esc(s.title)+'</b> · '+DAYS[nextTraining.day]+'</span>':'Demain : <b>'+esc(s.title)+'</b>')+'</p></section>';
  rest+='<div class="v2-coach">'+icon('coach','v2-ic v2-coach-ic')+'<div><p>'+esc(skipped?(SKIP_COACH[t.reason]||SKIP_COACH.autre):'C’est fait pour aujourd’hui. Tes muscles progressent pendant la récupération : prochaine séance '+(nextTraining&&nextTraining.offset>1?'le '+DAYS[nextTraining.day]:'demain')+'.')+'</p>'
   +(skipped?'<button type="button" class="v2-link" data-action="v2-skip-undo" data-id="'+esc(t.id)+'">Annuler, je me suis trompé</button>':'')+'</div></div>';
  return rest+extras()+'</section>';
 }
 // Prochaine séance : « Commencer » ouvre d'abord le récapitulatif (confirmer, choisir une autre séance ou passer).
 let html='<section class="v2-home">'+head+bar+'<section class="v2-next" aria-label="Prochaine séance"><div class="v2-next-top"><div><p class="v2-next-kicker">Prochaine séance</p><h2 class="v2-next-title">'+esc(s.title)+'</h2></div>'+ring(progress,wk)+'</div>'
  +'<div class="v2-chips">'+(s.focus||[]).map(f=>'<span>'+esc(f)+'</span>').join('')+'</div>'
  +'<dl class="v2-figures"><div><b>'+count+'</b> <span>exercices</span></div><div><b>'+totalSets(s)+'</b> <span>séries</span></div>'+(minutes?'<div><b>≈ '+Number(minutes)+'</b> <span>minutes</span></div>':'')+'</dl>'
  +'<button type="button" class="v2-btn v2-btn--light v2-btn--big" data-action="v2-recap" data-session="'+esc(s.id)+'">'+icon('play')+'Commencer</button></section>';
 if(next.passed)html+='<div class="v2-coach v2-passed">'+icon('coach','v2-ic v2-coach-ic')+'<div><p>'+esc('« '+next.passed.title+' » passée. Tu peux faire la suivante aujourd’hui.')+'</p><button type="button" class="v2-link" data-action="v2-skip-undo" data-id="'+esc(next.passed.id)+'">Annuler, je me suis trompé</button></div></div>';
 if(deload)html+='<div class="v2-coach">'+icon('coach','v2-ic v2-coach-ic')+'<div><p>Dernière semaine du cycle : semaine allégée. Moins de séries, mêmes charges, pour récupérer avant ton bilan.</p></div></div>';
 return html+extras()+'</section>';
}
// « Ta semaine » : jours (faite / passée / aujourd'hui), séances faites sur l'objectif, cardio.
function weekSection(v,cardio){
 const lab={done:'séance faite',skipped:'séance passée','':'pas de séance'};
 // L'anneau donne déjà « faites / objectif » : ici seulement l'objectif atteint.
 const line=v.done>=v.goal?'Objectif atteint ('+plural(v.done,'séance','séances')+').':'';
 return '<section class="v2-card v2-week"><div class="v2-week-head"><h2>Ta semaine</h2>'+(line?'<span>'+esc(line)+'</span>':'')+'</div>'
  +'<ol class="v2-weekdays">'+v.days.map((d,k)=>'<li class="'+[d.state&&'is-'+d.state,d.today&&'is-today',d.planned&&'is-planned'].filter(Boolean).join(' ')+'" aria-label="'+DAYS[k]+' : '+lab[d.state]+(d.today?' (aujourd’hui)':'')+'"><span aria-hidden="true">'+DAY1[k]+'</span>'+(d.state==='done'?icon('check','v2-ic v2-ic--xs'):'')+'</li>').join('')+'</ol>'
  +(v.days.some(d=>d.planned)?'<p class="v2-muted v2-week-plan">Tes jours : '+v.days.map((d,k)=>d.planned?DAYS[k]:null).filter(Boolean).join(', ')+'. Rien n’est bloqué si tu changes de jour.</p>':'')
  +'<p class="v2-week-legend" aria-hidden="true"><i class="is-done"></i>faite<i class="is-skipped"></i>passée<i class="is-today"></i>aujourd’hui</p>'
  +cardioHTML(cardio)+'</section>';
}
const fmtKg=v=>v>=1000?(v/1000).toLocaleString('fr-FR',{maximumFractionDigits:1})+' t':Number(v).toLocaleString('fr-FR')+' kg';
// Indicateurs : uniquement des chiffres issus des séries validées (aucune estimation présentée comme exacte).
function tiles(v,stats={}){
 // Volume : semaine passée (complète) contre la précédente, pour comparer semaine après semaine.
 const pw=v.prevVolume||0,pp=v.prevPrevVolume||0,delta=pp>0?Math.round((pw-pp)/pp*100):null;
 const t=[
  ['Séries validées',String(v.sets),'cette semaine'],
  ['Volume soulevé',fmtKg(pw),delta==null?'semaine passée':'semaine passée · '+(delta>=0?'+':'−')+Math.abs(delta)+' % vs la précédente'],
  ['Régularité',v.streak?plural(v.streak,'semaine','semaines'):'—',v.streak?'d’affilée à l’objectif':'atteins l’objectif cette semaine'],
  ['Records',stats.records==null?'—':String(stats.records),stats.lastRecord||'pendant ce cycle']];
 return '<section class="v2-tiles" aria-label="Tes indicateurs">'+t.map(([a,b,c])=>'<div class="v2-tile"><span>'+esc(a)+'</span><b'+(String(b).length>6?' class="is-long"':'')+'>'+esc(b)+'</b><small>'+esc(c)+'</small></div>').join('')+'</section>';
}
// Dernière séance effectuée : un appui ouvre son détail dans Progrès.
// Durée d'une séance : « < 1 min » sous une minute, comme sur l'écran de fin.
function durTxt(x){return x.minutes==null?null:(x.seconds!=null&&x.seconds<60?'< 1':x.minutes)+' min'}
function lastCard(last){return '<button type="button" class="v2-card v2-last" data-action="v2-last-open" data-id="'+esc(last.id)+'"><span class="v2-last-kicker">Dernière séance</span><b>'+esc(last.title)+'</b><small>'+esc([dayText(last.date),durTxt(last),plural(last.sets,'série','séries')].filter(Boolean).join(' · '))+'</small>'+icon('right','v2-ic v2-ic--sm')+'</button>'}
function weekCard({weekLine,record,rhythm,cardio}){return '<section class="v2-card v2-week">'+(weekLine?'<p class="v2-week-line">'+esc(weekLine)+'</p>':'')+rhythmHTML(rhythm)+cardioHTML(cardio)+(record?'<p class="v2-muted">'+icon('trophy','v2-ic v2-ic--sm')+esc(record)+'</p>':'')+'</section>'}
const SKIP_COACH={malade:'Repose-toi et hydrate-toi. Reprends quand tu te sens mieux, sinon passe encore : aucune séance à rattraper.',
 douleur:'Ne force pas sur une douleur. Si elle dure ou s’aggrave, demande l’avis d’un professionnel de santé. Aucune séance à rattraper.',
 temps:'Pas de souci : la suite avance, sans rattrapage. La séance suivante reste possible aujourd’hui.',
 envie:'Ça arrive. La suite avance sans rattrapage ; la séance suivante reste possible aujourd’hui si tu changes d’avis.',
 autre:'Séance passée : la suite avance, sans rattrapage. La suivante reste possible aujourd’hui.'};
const SKIP_REASONS=[['malade','Je suis malade'],['douleur','J’ai une douleur ou une blessure'],['temps','Pas le temps aujourd’hui'],['envie','Pas envie aujourd’hui'],['autre','Autre raison']];
function skipSheet({session}={}){
 return '<div class="v2-sheet-wrap"><button type="button" class="v2-veil" data-action="v2-close-sheet" aria-label="Fermer"></button><section class="v2-sheet" role="dialog" aria-modal="true" aria-label="Passer la séance"><button type="button" class="v2-grab" data-action="v2-close-sheet" aria-label="Fermer (ou fais glisser vers le bas)"><i></i></button><h2>Pas de séance aujourd’hui ?</h2><p class="v2-muted">'+esc(session.title)+' sera notée comme passée : ta suite avance à la séance suivante, sans rattrapage. La suivante reste possible aujourd’hui.</p>'
  +SKIP_REASONS.map(([v,t])=>'<button type="button" class="v2-opt" data-action="v2-skip-confirm" data-session="'+esc(session.id)+'" data-reason="'+v+'"><span><b>'+t+'</b></span></button>').join('')
  +'<button type="button" class="v2-btn v2-btn--ghost" data-action="v2-recap" data-session="'+esc(session.id)+'">Finalement, je la fais</button></section></div>';
}
// Récapitulatif avant de commencer : on confirme la bonne séance, on en choisit une autre du tour, ou on la passe.
function recapSheet({session,minutes=null,userExercises=[],remaining=[],choosing=false,planned=null}={}){
 const wrap=(label,body)=>'<div class="v2-sheet-wrap"><button type="button" class="v2-veil" data-action="v2-close-sheet" aria-label="Fermer"></button><section class="v2-sheet v2-recap" role="dialog" aria-modal="true" aria-label="'+label+'"><button type="button" class="v2-grab" data-action="v2-close-sheet" aria-label="Fermer (ou fais glisser vers le bas)"><i></i></button>'+body+'</section></div>';
 if(choosing)return wrap('Choisir une séance','<h2>Quelle séance aujourd’hui ?</h2><p class="v2-muted">Les séances qui te restent dans ce tour. Celle que tu ne fais pas reste à faire.</p>'
  +remaining.map(x=>'<button type="button" class="v2-opt'+(x.id===planned?' is-current':'')+'" data-action="v2-recap" data-session="'+esc(x.id)+'"><span><b>'+esc(x.title)+(x.id===planned?' · prévue':'')+'</b><small>'+esc([(x.focus||[]).join(', '),plural((x.exercises||[]).length,'exercice','exercices')].filter(Boolean).join(' · '))+'</small></span></button>').join(''));
 const ex=session.exercises||[];
 return wrap('Récapitulatif de la séance','<p class="v2-next-kicker v2-recap-kicker">C’est bien cette séance ?</p><h2 class="v2-recap-title">'+esc(session.title)+'</h2>'
  +'<p class="v2-muted">'+esc([(session.focus||[]).join(', '),plural(ex.length,'exercice','exercices'),plural(totalSets(session),'série','séries'),minutes?'≈ '+Number(minutes)+' min':''].filter(Boolean).join(' · '))+'</p>'
  +'<ol class="v2-recap-list">'+ex.map(e=>'<li><b>'+esc(nameOf(e.exercise_key,userExercises))+'</b><span>'+Number(e.sets)+' × '+reps(e.reps_min,e.reps_max)+'</span></li>').join('')+'</ol>'
  +'<button type="button" class="v2-btn v2-btn--big" data-action="v2-start" data-session="'+esc(session.id)+'">'+icon('play')+'Oui, je commence</button>'
  +'<div class="v2-recap-alt">'+(remaining.length>1?'<button type="button" class="v2-btn v2-btn--ghost" data-action="v2-recap-choose" data-session="'+esc(session.id)+'">'+icon('swap')+'Choisir une autre séance</button>':'')
  +'<button type="button" class="v2-btn v2-btn--ghost" data-action="v2-skip" data-session="'+esc(session.id)+'">Je ne la fais pas aujourd’hui</button></div>');
}

function chooser({sessions=[],current}={}){
 return '<div class="v2-sheet-wrap"><button type="button" class="v2-veil" data-action="v2-close-sheet" aria-label="Fermer"></button><section class="v2-sheet" role="dialog" aria-modal="true" aria-label="Choisir une séance"><button type="button" class="v2-grab" data-action="v2-close-sheet" aria-label="Fermer (ou fais glisser vers le bas)"><i></i></button><h2>Quelle séance aujourd’hui ?</h2>'
  +sessions.map(s=>'<button type="button" class="v2-opt'+(s.id===current?' is-current':'')+'" data-action="v2-pick-session" data-session="'+esc(s.id)+'"><span><b>'+esc(s.title)+'</b><small>'+esc((s.focus||[]).join(', '))+' · '+plural((s.exercises||[]).length,'exercice','exercices')+'</small></span></button>').join('')+'</section></div>';
}

const RATES=[[3,'Facile','3 reps ou + en réserve'],[2,'Correct','1 ou 2 en réserve'],[0,'Dur','plus rien en réserve']];
function session({tip=null,workout,index=0,hold=null,elapsed=0,paused=false,pausedFor=0,rest=null,last={},advice={},userExercises=[],pending=0,rate=null,light=false,intro=false,warmup=null,guide=0}={}){
 // Écran de série sur une seule page, sans défilement : en-tête, une carte (séries, ressenti, conseil, réglage, Valider), pied.
 // Le repos s'ouvre en plein écran (anneau, ressenti, série suivante) ; « Réduire » le ramène en barre au-dessus du pied.
 const list=ordered(workout).filter(e=>e.status!=='skipped');
 const i=Math.max(0,Math.min(index,list.length-1)),e=list[i];
 if(!e)return '<section class="v2-session"><p>Aucun exercice dans cette séance.</p><button type="button" class="v2-btn v2-btn--ghost v2-btn--danger" data-action="v2-abandon">Abandonner la séance</button></section>';
 const p=e.plan||{},prev=last[e.exercise_key],name=nameOf(e.exercise_key,userExercises),kind=kindOf(e.exercise_key,userExercises),tm=kind==='hold',cardio=kind==='cardio',bw=kind==='reps',cur=e.sets.find(x=>!x.completed);
 const sides=tm?(globalThis.SteroidCatalogue?.sidesOf?.(e.exercise_key)||1):1;
 const target=cardio?cardioMin(p)+' min'+(e.sets.length>1?' · '+plural(e.sets.length,'bloc','blocs'):''):reps(p.reps_min,p.reps_max)+unit(e.exercise_key,userExercises)+(sides>1?' par côté':'');
 let html='<section class="v2-session v2-one" aria-label="Séance en cours"><header class="v2-session-top"><button type="button" class="v2-homebtn" data-action="v2-exit" aria-label="Accueil : la séance reste en cours">'+icon('left','v2-ic v2-ic--sm')+'<span>Accueil</span></button>'
  +'<button type="button" class="v2-chrono'+(paused?' is-paused':'')+'" data-action="'+(paused?'v2-resume':'v2-pause')+'" aria-label="'+(paused?'Reprendre la séance':'Mettre la séance en pause')+'">'+icon(paused?'play':'pause','v2-ic v2-ic--sm')+'<span>'+clock(elapsed)+'</span></button>'
  +'<button type="button" class="v2-iconbtn" data-action="v2-more" aria-label="Plus d’options">'+icon('more')+'</button></header>'
  +'<div class="v2-steps" aria-label="Exercice '+(i+1)+' sur '+list.length+'">'+list.map((x,k)=>'<i class="'+(x.sets.every(s=>s.completed)?'is-done':k===i?'is-current':'')+'"></i>').join('')+'</div>';
 if(paused)html+='<div class="v2-paused" role="status">'+icon('pause','v2-ic v2-ic--sm')+'<span><b>En pause'+(pausedFor>=60?' depuis '+Math.floor(pausedFor/60)+' min':'')+'.</b> Ce temps ne compte pas.</span><button type="button" class="v2-link" data-action="v2-resume">Reprendre</button></div>';
 // En-tête : pictogramme (ouvre « Comment faire »), nom, position et consigne courte.
 const M=globalThis.SteroidMoves,{pattern}=moveInfo(e.exercise_key,userExercises);
 html+='<div class="v2-ex-head2"><button type="button" class="v2-ex-pic" data-action="v2-howto" aria-label="Comment faire : '+esc(name)+'">'+(M?.pic?M.pic(e.exercise_key,pattern,{size:52}):'')+'</button>'
  +'<div class="v2-ex-id"><h1 class="v2-ex-title'+(String(name).length>26?' is-long':'')+'" title="'+esc(name)+'">'+esc(name)+'</h1><p>Exercice '+(i+1)+' sur '+list.length+' · '+esc(target)+'</p><button type="button" class="v2-inline-link" data-action="v2-howto">Comment faire</button></div></div>';
 if(light&&i===0)html+='<p class="v2-note">'+icon('coach','v2-ic v2-ic--sm')+'<span><b>Semaine allégée :</b> moins de séries, mêmes charges.</span></p>';
 if(intro&&!light&&i===0)html+='<p class="v2-note">'+icon('coach','v2-ic v2-ic--sm')+'<span><b>Semaine de prise en main :</b> garde 3 répétitions en réserve, on cale les charges.</span></p>';
 if(warmup&&warmup.ex===e.id)html+=warmBlock(warmup);
 // Carte de la série
 const restFull=Boolean(rest&&!rest.min);
 const doneText=s=>cardio?(e.sets.length>1?'Bloc '+s.set_number:'Cardio')+' validé : '+(s.reps??'—')+' min'+(s.distance_km!=null?', '+km(s.distance_km):''):tm?'Tenue '+s.set_number+' validée : '+(s.reps??'—')+' secondes'+(sides>1?' par côté':''):bw?'Série '+s.set_number+' validée : '+(s.reps??'—')+' répétitions':'Série '+s.set_number+' validée : '+(s.weight==null?'—':kg(s.weight)+' kg')+' × '+(s.reps??'—');
 const dot=s=>s.completed?'<button type="button" class="v2-dot is-done" data-action="v2-set" data-ex="'+esc(e.id)+'" data-set="'+s.set_number+'" aria-pressed="true" aria-label="'+doneText(s)+' (toucher pour la rouvrir)">'+s.set_number+'</button>'
  :'<span class="v2-dot'+(s===cur?' is-current':'')+'" aria-hidden="true">'+s.set_number+'</span>';
 html+='<div class="v2-card-set"><div class="v2-card-row"><div class="v2-dots" role="group" aria-label="Séries">'+e.sets.map(dot).join('')+'</div>'+(prev?'<span class="v2-lastline">Dernière fois <b>'+(cardio?(prev.reps??'—')+' min'+(prev.distance_km!=null?' · '+km(prev.distance_km):''):tm?(prev.reps??'—')+' s':bw?(prev.reps??'—')+' rép.':(prev.weight==null?'—':kg(prev.weight))+' × '+(prev.reps??'—'))+'</b></span>':'')+'</div>';
 if(advice[e.exercise_key])html+='<p class="v2-advice2">'+esc(advice[e.exercise_key].text)+'</p>';
 if(rate&&!restFull)html+=rateBlock(rate,'v2-rate2'+(guide===3?' is-spot':''));
 if(cur&&cardio){
  // Cardio : un grand chrono (durée prévue). Démarrer lance un 3-2-1 puis le compte à rebours ; la fin ou « Terminer » valide
  // le bloc avec la durée faite. Sans chrono : noter la durée (et la distance) puis « Valider ».
  const n=cur.set_number,tgt=cardioMin(p),on=Boolean(hold&&hold.ex===e.id&&hold.set===n);
  const field=(f,lab,mode,max,ph,val,suffix)=>'<label class="v2-cfield"><span>'+lab+'</span><span class="v2-cfield-in"><input class="v2-cell" aria-label="'+lab+'" data-v2-field="'+f+'" data-ex="'+esc(e.id)+'" data-set="'+n+'" type="text" inputmode="'+mode+'" autocomplete="off" maxlength="'+max+'" placeholder="'+ph+'" value="'+(val==null?'':esc(String(val).replace('.',',')))+'"><small>'+suffix+'</small></span></label>';
  html+='<div class="v2-current v2-hold-card v2-cardio-card" aria-label="'+(e.sets.length>1?'Bloc '+n+' sur '+e.sets.length:'Cardio')+'"><p class="v2-current-title">'+(e.sets.length>1?'Bloc '+n+' <small>sur '+e.sets.length+'</small>':'Cardio <small>'+tgt+' min</small>')+'</p>'
   +(on?holdView(hold,'Cardio en cours')+'<button type="button" class="v2-btn v2-btn--big v2-hold-stop" data-action="v2-hold-stop" data-ex="'+esc(e.id)+'" data-set="'+n+'">'+icon('check','v2-ic v2-ic--sm')+'Terminer</button>'
    :'<div class="v2-hold" data-phase="idle"><span class="v2-hold-time">'+clock(tgt*60)+'</span><small>objectif</small></div>'
     +'<button type="button" class="v2-btn v2-btn--big v2-hold-start" data-action="v2-hold-start" data-ex="'+esc(e.id)+'" data-set="'+n+'"'+(paused?' disabled':'')+'>'+icon('play','v2-ic v2-ic--sm')+'Démarrer</button>')
   +'<div class="v2-cardio-fields">'+(on?'':field('reps','Durée','numeric',3,String(tgt),cur.reps,'min'))+field('distance_km','Distance','decimal',5,'facultatif',cur.distance_km,'km')+'</div>'
   +(on?'':'<button type="button" class="v2-btn v2-btn--ghost" data-action="v2-set" data-ex="'+esc(e.id)+'" data-set="'+n+'" aria-pressed="false">'+icon('check','v2-ic v2-ic--sm')+'Valider sans chrono</button>')
   +'</div>';
 }else if(cur&&tm){
  // Tenue (gainage) : un seul bouton. Démarrer lance un 3-2-1 puis le compte à rebours (côté gauche puis droit si besoin) ;
  // la fin ou « Arrêter » valide la série et lance le repos.
  const n=cur.set_number,tgt=Math.max(1,Math.round(Number(p.reps_min)||30)),on=Boolean(hold&&hold.ex===e.id&&hold.set===n);
  html+='<div class="v2-current v2-hold-card" aria-label="Tenue '+n+' sur '+e.sets.length+'"><p class="v2-current-title">Tenue '+n+' <small>sur '+e.sets.length+'</small></p>'
   +(on?holdView(hold,'Tenue en cours')
     +'<button type="button" class="v2-btn v2-btn--big v2-hold-stop" data-action="v2-hold-stop" data-ex="'+esc(e.id)+'" data-set="'+n+'">'+icon('pause','v2-ic v2-ic--sm')+'Arrêter</button>'
    :'<div class="v2-hold" data-phase="idle"><span class="v2-hold-time">'+clock(tgt)+'</span><small>'+(sides>1?'cible par côté (gauche puis droit)':'cible')+'</small></div>'
     +'<button type="button" class="v2-btn v2-btn--big v2-hold-start" data-action="v2-hold-start" data-ex="'+esc(e.id)+'" data-set="'+n+'"'+(paused?' disabled':'')+'>'+icon('clock','v2-ic v2-ic--sm')+'Démarrer</button>')
   +'</div>';
}else if(cur){
  const n=cur.set_number,tp=tip&&tip.ex===e.id&&tip.set===n?tip:null,wStep=globalThis.SteroidCatalogue?.loadStep?.(e.exercise_key,userExercises)||0.5,wTxt=String(wStep).replace('.',','),rStep=tm?5:1;
  const cell=(f,lab,mode,max)=>'<input class="v2-cell v2-big" aria-label="'+lab+' série '+n+'" data-v2-field="'+f+'" data-ex="'+esc(e.id)+'" data-set="'+n+'" type="text" inputmode="'+mode+'" autocomplete="off" maxlength="'+max+'" placeholder="—" data-len="'+String(cur[f]==null?'':String(cur[f]).replace('.',',')).length+'" value="'+(cur[f]==null?'':esc(String(cur[f]).replace('.',',')))+'">';
  const step=(f,dlt,lab)=>'<button type="button" class="v2-step" data-action="v2-step" data-ex="'+esc(e.id)+'" data-set="'+n+'" data-f="'+f+'" data-d="'+dlt+'" aria-label="'+lab+'">'+icon(dlt<0?'minus':'plus')+'</button>';
  html+=(tp?'<div class="v2-tip v2-tip--'+tp.kind+'" role="status" aria-label="'+(tp.kind==='up'?'Belle marge sur la série précédente':'Série précédente trop lourde')+' : essaie '+kg(tp.weight)+' kilos">'+icon(tp.kind==='up'?'up':'down','v2-ic v2-ic--sm')+'<span>Essaie <b>'+kg(tp.weight)+' kg</b></span><button type="button" class="v2-tip-apply" data-action="v2-tip-apply">Appliquer</button></div>':'')
   +'<div class="v2-current" aria-label="Série '+n+' sur '+e.sets.length+'"><p class="v2-current-title">Série '+n+' <small>sur '+e.sets.length+'</small></p><div class="v2-steppers'+(guide===1?' is-spot':'')+'">'
   +(tm||bw?'':'<div class="v2-stepper"><span>kg</span><div>'+step('weight',-wStep,'Retirer '+wTxt+' kg')+cell('weight','Charge (kg)','decimal',6)+step('weight',wStep,'Ajouter '+wTxt+' kg')+'</div><small class="v2-hint">pas de '+wTxt+' kg</small></div>')
   +'<div class="v2-stepper"><span>'+(tm?'sec.':'rép.')+'</span><div>'+step('reps',-rStep,tm?'Retirer 5 secondes':'Retirer une répétition')+cell('reps',tm?'Secondes':'Répétitions','numeric',3)+step('reps',rStep,tm?'Ajouter 5 secondes':'Ajouter une répétition')+'</div>'+(p.reps_min!=null?'<small class="v2-hint">cible '+reps(p.reps_min,p.reps_max).replace(/\s*rép\.?$/,'')+'</small>':'')+'</div></div>'
   +(tm?(hold&&hold.ex===e.id&&hold.set===n?'<div class="v2-hold" role="timer" aria-label="Tenue en cours"><span class="v2-hold-time">'+clock(hold.remaining)+'</span><small>sur '+clock(hold.total)+'</small><button type="button" class="v2-btn v2-btn--ghost" data-action="v2-hold-stop" data-ex="'+esc(e.id)+'" data-set="'+n+'">'+icon('pause','v2-ic v2-ic--sm')+'Arrêter la tenue</button></div>':'<button type="button" class="v2-btn v2-btn--ghost v2-hold-start" data-action="v2-hold-start" data-ex="'+esc(e.id)+'" data-set="'+n+'">'+icon('clock','v2-ic v2-ic--sm')+'Lancer la tenue'+(p.reps_min!=null?' ('+Math.round(Number(p.reps_min))+' s)':'')+'</button>'):'')
   +'<button type="button" class="v2-btn v2-btn--big v2-validate'+(guide===2?' is-spot':'')+'" data-action="v2-set" data-ex="'+esc(e.id)+'" data-set="'+n+'" aria-pressed="false">'+icon('check')+'Valider la série '+n+'</button></div>';
 }else{const ds=e.sets.filter(x=>x.completed),mins=ds.reduce((n,x)=>n+(Number(x.reps)||0),0),dist=ds.reduce((n,x)=>x.distance_km!=null?(n||0)+Number(x.distance_km):n,null);
  html+='<p class="v2-ex-done">'+icon('check','v2-ic v2-ic--sm')+'<span>'+(cardio?'Cardio fait : '+mins+' min'+(dist!=null?' · '+km(dist):'')+'.':'Toutes les séries sont faites.')+'</span></p>'}
 html+='</div>';
 // Pied : repos réduit (barre) puis navigation
 const anyDone=(workout.exercises||[]).some(x=>(x.sets||[]).some(z=>z.completed)),allDone=list.every(x=>x.sets.every(z=>z.completed));
 // « Terminer la séance » : sur le dernier exercice, ou dès que toutes les séries sont faites (où que l'on soit).
 const lastOne=i===list.length-1||(allDone&&anyDone);
 const pct=rest?.total?Math.max(0,Math.min(1,rest.remaining/rest.total)).toFixed(3):1,time=rest?clock(rest.remaining).replace(/^0(\d):/,'$1:'):'';
 // Tenue ou cardio en cours sur un autre exercice : rappel en bas, qui y ramène.
 const away=hold&&hold.ex!==e.id&&!restFull?list.find(x=>x.id===hold.ex):null;
 if(away)html+='<button type="button" class="v2-hold-away" data-action="v2-hold-go" data-ex="'+esc(away.id)+'" aria-label="Chrono en cours : '+esc(nameOf(away.exercise_key,userExercises))+'. Y aller">'
  +'<span class="v2-hold" role="timer" data-phase="'+esc((hold.phase||'go')+(hold.side||1))+'">'+icon('clock','v2-ic v2-ic--sm')+'<b class="v2-hold-time">'+holdText(hold)+'</b></span><span class="v2-hold-away-name">'+esc(nameOf(away.exercise_key,userExercises))+'</span><span class="v2-rest-open">Voir</span></button>';
 html+='<footer class="v2-session-foot">'+(rest&&!restFull?'<button type="button" class="v2-rest v2-rest-bar" data-action="v2-rest-max" data-next="'+esc(rest.nextText||'')+'" style="--p:'+pct+'" role="timer" aria-label="Repos en cours : agrandir"><span class="v2-ring v2-ring--sm" aria-hidden="true"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19"/><circle class="v2-ring-on" cx="22" cy="22" r="19" pathLength="1"/></svg></span><span>Repos</span><b class="v2-rest-time">'+time+'</b><span class="v2-rest-open">Agrandir</span></button>':'')
  +'<div class="v2-nav"><button type="button" class="v2-btn v2-btn--ghost" data-action="v2-prev" aria-label="Exercice précédent" '+(i===0?'disabled':'')+'>'+icon('left')+'</button><button type="button" class="v2-btn v2-btn--ghost v2-btn--icon" data-action="v2-machine" data-ex="'+esc(e.id)+'" aria-label="Machine prise : remplacer ou faire plus tard">'+icon('swap')+'</button>'
  +(lastOne?(anyDone?'<button type="button" class="v2-btn" data-action="v2-finish">Terminer la séance</button>':'<button type="button" class="v2-btn v2-btn--ghost v2-btn--danger" data-action="v2-abandon">Abandonner la séance</button>'):'<button type="button" class="v2-btn'+(cur?' v2-btn--ghost':'')+'" data-action="v2-next">Exercice suivant'+icon('right')+'</button>')+'</div>'
  +(pending?'<p class="v2-sync">'+plural(pending,'modification en attente d’envoi','modifications en attente d’envoi')+'</p>':'')+'</footer>';
 // Repos plein écran
 if(restFull)html+='<div class="v2-rest v2-rest-full" role="timer" data-next="'+esc(rest.nextText||'')+'" style="--p:'+pct+'" aria-label="Repos"><div class="v2-rest-head"><span>Repos · '+esc(name)+'</span><button type="button" class="v2-iconbtn" data-action="v2-rest-min" aria-label="Réduire le repos">'+icon('down')+'</button></div>'
  +'<div class="v2-rest-ring"><svg viewBox="0 0 220 220" aria-hidden="true"><circle cx="110" cy="110" r="98" pathLength="1"/><circle class="v2-ring-on" cx="110" cy="110" r="98" pathLength="1"/></svg><div><b class="v2-rest-time">'+time+'</b><small>sur '+clock(rest.total||rest.remaining).replace(/^0(\d):/,'$1:')+'</small></div></div>'
  +'<div class="v2-rest-actions"><button type="button" class="v2-rest-pill" data-action="v2-rest-plus">+30 s</button><button type="button" class="v2-rest-pill" data-action="v2-rest-skip">Passer le repos</button></div>'
  // Dernier exercice ou tout est fait : on peut terminer sans attendre la fin du repos.
  +(lastOne&&anyDone?'<button type="button" class="v2-btn v2-rest-finish" data-action="v2-finish">Terminer la séance</button>':'')
  +(rate?rateBlock(rate,'v2-rate-full'+(guide===3?' is-spot':'')):'')
  +(rest.next?'<div class="v2-rest-next"><div><span>Ensuite · '+esc(rest.next.label)+'</span><b>'+esc(rest.next.value)+'</b></div>'+(rest.next.edit?'<button type="button" data-action="v2-rest-min">Modifier</button>':'')+'</div>':'')+'</div>';
 if(guide===1||guide===2||(guide===3&&rate))html+=guideCard(guide);
 return html+'</section>';
}
// Échauffement : 2 séries modifiables (kg × rép.), proposées d'après la charge de travail, non comptées.
function warmBlock(wu){
 const ex=esc(wu.ex),cell=(i,f,v,lab,mode,max,ph)=>'<input class="v2-cell" data-v2-warm="'+f+'" data-ex="'+ex+'" data-i="'+i+'" type="text" inputmode="'+mode+'" autocomplete="off" maxlength="'+max+'" aria-label="'+lab+'" placeholder="'+ph+'" value="'+(v==null?'':esc(String(v).replace('.',',')))+'">';
 const sets=wu.sets||[{weight:null,reps:8},{weight:null,reps:4}];
 // Replié (par défaut) : une seule ligne, chaque série d'échauffement se coche d'un appui ; « Modifier » ouvre la saisie.
 if(!wu.open)return '<div class="v2-warm is-compact" role="group" aria-label="Échauffement, non compté"><span class="v2-warm-label">Échauffement</span>'
  +sets.map((x,i)=>'<button type="button" class="v2-warm-chip'+(x.done?' is-done':'')+'" data-action="v2-warm-done" data-ex="'+ex+'" data-i="'+i+'" aria-pressed="'+(x.done?'true':'false')+'" aria-label="Échauffement '+(i+1)+' : '+(x.weight==null?'charge à régler':kg(x.weight)+' kilos')+' × '+(x.reps??'—')+(x.done?', fait (toucher pour annuler)':', marquer comme fait')+'">'+(x.done?icon('check','v2-ic v2-ic--sm'):'')+(x.weight==null?'—':kg(x.weight))+' × '+(x.reps??'—')+'</button>').join('')
  +'<button type="button" class="v2-warm-edit" data-action="v2-warm-toggle" aria-expanded="false" aria-label="Modifier l’échauffement">'+icon('down','v2-ic v2-ic--sm')+'</button></div>';
 return '<div class="v2-warm is-open" role="group" aria-label="Échauffement, non compté"><div class="v2-warm-head">'+icon('coach','v2-ic v2-ic--sm')+'<span><b>Échauffement</b> · non compté<small>'+(wu.ref!=null?'Proposé d’après ta charge de travail ('+kg(wu.ref)+' kg).':'Indique ta charge de travail pour avoir une proposition.')+'</small></span><button type="button" class="v2-warm-edit" data-action="v2-warm-toggle" aria-expanded="true" aria-label="Replier l’échauffement">'+icon('up','v2-ic v2-ic--sm')+'</button></div>'
  +sets.map((x,i)=>'<div class="v2-warm-row'+(x.done?' is-done':'')+'"><span class="v2-warm-n">'+(i+1)+'</span>'
   +'<label class="v2-warm-f">'+cell(i,'weight',x.weight,'Charge échauffement '+(i+1),'decimal',5,'—')+'<small>kg</small></label><span class="v2-warm-x">×</span>'
   +'<label class="v2-warm-f">'+cell(i,'reps',x.reps,'Répétitions échauffement '+(i+1),'numeric',3,'—')+'<small>rép.</small></label>'
   +'<button type="button" class="v2-warm-ok" data-action="v2-warm-done" data-ex="'+ex+'" data-i="'+i+'" aria-pressed="'+(x.done?'true':'false')+'" aria-label="Échauffement '+(i+1)+(x.done?' fait (toucher pour annuler)':' : marquer comme fait')+'">'+icon('check','v2-ic v2-ic--sm')+'</button></div>').join('')
  +'</div>';
}
// Chrono d'une tenue ou d'un cardio : 3-2-1 (« Prêt ? »), puis le temps restant ; « Change de côté » entre deux côtés.
function holdText(h){return h.phase==='lead'||h.phase==='switch'?String(h.remaining):clock(h.remaining)}
function holdView(h,label){
 const cap=h.phase==='lead'?'Prêt ?':h.phase==='switch'?'Change de côté':(h.sides>1?'Côté '+(h.side===1?'gauche':'droit')+' · ':'')+'sur '+clock(h.total);
 return '<div class="v2-hold'+(h.phase==='lead'||h.phase==='switch'?' is-lead':'')+'" data-phase="'+esc((h.phase||'go')+(h.side||1))+'" role="timer" aria-label="'+esc(label)+'"><span class="v2-hold-time">'+holdText(h)+'</span><small>'+esc(cap)+'</small></div>';
}
// Ressenti de la série validée en un appui (répétitions en réserve : Facile ≥ 3, Correct 1-2, Dur 0).
function rateBlock(rate,cls){
 const what=rate.kind==='cardio'?'Ce cardio':rate.kind==='hold'?'La tenue '+rate.set:'La série '+rate.set,tip=rate.kind==='cardio'||rate.kind==='hold'?['facile, tu aurais pu continuer','juste ce qu’il faut','tu étais au bout']:null;
 return '<div class="'+cls+'" role="group" aria-label="Ressenti : '+esc(what)+'"><span>'+esc(what)+' était…</span><div>'+RATES.map(([v,t,h],k)=>[v,t,tip?tip[k]:h]).map(([v,t,h])=>'<button type="button" data-action="v2-rir" data-ex="'+esc(rate.ex)+'" data-set="'+rate.set+'" data-rir="'+v+'" aria-pressed="'+(rate.rir===v)+'" title="'+esc(h)+'">'+t+'</button>').join('')+'</div></div>';
}

function machineSheet({exercise,alternatives=[],canLater=true,practiced={}}={}){
 const p=exercise.plan||{};
 const work=(p.sets||exercise.sets.length)+' × '+(p.reps_min===p.reps_max?p.reps_min:p.reps_min+'–'+p.reps_max)+', repos '+restText(p.rest_seconds);
 let html='<div class="v2-sheet-wrap"><button type="button" class="v2-veil" data-action="v2-close-sheet" aria-label="Fermer"></button><section class="v2-sheet" role="dialog" aria-modal="true" aria-label="Machine prise"><button type="button" class="v2-grab" data-action="v2-close-sheet" aria-label="Fermer (ou fais glisser vers le bas)"><i></i></button><h2>Machine prise ? Pas de souci.</h2><p class="v2-muted">On garde le même travail : '+work+'.</p>';
 if(canLater)html+='<button type="button" class="v2-opt v2-opt--main" data-action="v2-later" data-ex="'+esc(exercise.id)+'">'+icon('later')+'<span><b>Faire plus tard</b><small>Passe en fin de séance. La machine se libère souvent vite.</small></span></button>';
 if(alternatives.length){
  html+='<p class="v2-sheet-label">Ou le remplacer par</p>'+alternatives.map(a=>'<button type="button" class="v2-opt" data-action="v2-sub" data-ex="'+esc(exercise.id)+'" data-key="'+esc(a.key)+'"><span><b>'+esc(a.name)+'</b><small>Même mouvement'+(practiced[a.key]?' · déjà fait '+plural(practiced[a.key],'fois','fois'):'')+'</small></span><span class="v2-tag">'+(a.role==='base'?'Base':'Finition')+'</span></button>').join('')
   +'<label class="v2-check"><input type="checkbox" id="v2-keep"> Garder ce remplacement dans mon programme</label>';
 }else html+='<p class="v2-note">Aucun remplaçant du même type avec ton matériel. Tu peux le faire plus tard ou le passer.</p>';
 return html+'<button type="button" class="v2-link v2-link--center" data-action="v2-skip-ex" data-ex="'+esc(exercise.id)+'">'+icon('skip','v2-ic v2-ic--sm')+'Passer cet exercice</button></section></div>';
}

// Guide de la première série : 3 étapes courtes, une seule fois (l'étape 3 attend que la première série soit validée).
const GUIDE=[null,
 {t:'Règle ta série',p:'Choisis la charge (kg) et les répétitions que tu vas faire : touche − et +, ou touche le chiffre pour le taper.',h:'Première fois ? Prends léger, tu monteras ensuite.',b:'Suivant'},
 {t:'Valide quand c’est fait',p:'Ta série est terminée ? Appuie sur Valider. Le repos démarre tout seul.',h:'',b:'Compris'},
 {t:'Dis comment c’était',p:'Facile, Correct ou Dur : l’app s’en sert pour te proposer la bonne charge la prochaine fois.',h:'Tu peux aussi ne rien choisir.',b:'Compris'}];
function guideCard(step){
 const g=GUIDE[step];if(!g)return '';
 return '<aside class="v2-guide" role="region" aria-label="Guide de ta première série" data-step="'+step+'"><div class="v2-guide-top"><span class="v2-guide-dots" aria-hidden="true">'+[1,2,3].map(k=>'<i'+(k===step?' class="is-on"':k<step?' class="is-past"':'')+'></i>').join('')+'</span><span class="v2-guide-count">Étape '+step+' sur 3</span><button type="button" class="v2-guide-skip" data-action="v2-guide-skip">Passer le guide</button></div>'
  +'<h2>'+g.t+'</h2><p>'+g.p+'</p>'+(g.h?'<p class="v2-guide-hint">'+g.h+'</p>':'')
  +'<button type="button" class="v2-btn v2-guide-next" data-action="v2-guide-next">'+g.b+'</button></aside>';
}
function moreSheet({exercise,anyDone=true,restAlert=null}={}){
 const rpe=exercise?.rpe;
 return '<div class="v2-sheet-wrap"><button type="button" class="v2-veil" data-action="v2-close-sheet" aria-label="Fermer"></button><section class="v2-sheet" role="dialog" aria-modal="true" aria-label="Options de la séance"><button type="button" class="v2-grab" data-action="v2-close-sheet" aria-label="Fermer (ou fais glisser vers le bas)"><i></i></button><h2>Options</h2>'+(exercise?'<button type="button" class="v2-btn v2-btn--ghost" data-action="v2-machine" data-ex="'+esc(exercise.id)+'">'+icon('swap')+'Machine prise</button>':'')
  +(()=>{let on=true;try{on=globalThis.localStorage?.getItem('nolsprog-sound')!=='off'}catch{}return '<button type="button" class="v2-btn v2-btn--ghost" data-action="sound-toggle" aria-pressed="'+on+'">'+icon(on?'sound':'mute')+(on?'Bips du repos : activés':'Bips du repos : coupés')+'</button>'})()
  +'<button type="button" class="v2-btn v2-btn--ghost" data-action="v2-guide-replay">'+icon('coach')+'Revoir le guide de la série</button>'
  // Alerte téléphone verrouillé : null = invité ; 'off-device' = rappels non activés sur cet appareil.
  +(restAlert==='off-device'?'<p class="v2-muted v2-center">Alerte de fin de repos téléphone verrouillé : active les rappels dans Programme sur cet appareil.</p>':restAlert==null?'':'<button type="button" class="v2-btn v2-btn--ghost" data-action="rest-alert-toggle" aria-pressed="'+(restAlert==='on')+'">'+icon('clock')+(restAlert==='on'?'Alerte écran verrouillé : activée':'Alerte écran verrouillé : coupée')+'</button>')

  +(anyDone?'<button type="button" class="v2-btn" data-action="v2-finish">Terminer la séance</button><button type="button" class="v2-btn v2-btn--ghost v2-btn--danger" data-action="v2-abandon">Abandonner la séance</button><p class="v2-muted v2-center">Tu peux terminer sans tout valider : seules les séries validées comptent. Abandonner : rien ne compte.</p>'
   :'<button type="button" class="v2-btn v2-btn--ghost" data-action="v2-wrong-session">Ce n’est pas la bonne séance</button><button type="button" class="v2-btn v2-btn--ghost v2-btn--danger" data-action="v2-abandon">Abandonner la séance</button><p class="v2-muted v2-center">Aucune série validée : la séance ne compte pas tant que tu n’en valides pas une.</p>')+'</section></div>';
}

function idlePrompt(minutes){
 return '<div class="v2-sheet-wrap"><section class="v2-sheet" role="alertdialog" aria-modal="true" aria-label="Tu étais en pause ?"><h2>Tu étais en pause ?</h2><p class="v2-muted">Aucune action depuis '+(minutes>=720?'hier':minutes>=120?Math.round(minutes/60)+' h':Number(minutes)+' min')+'.</p><button type="button" class="v2-btn" data-action="v2-idle-yes">Oui, ne pas compter ce temps</button><button type="button" class="v2-btn v2-btn--ghost" data-action="v2-idle-no">Non, je m’entraînais</button></section></div>';
}

// Fin de séance : 50 phrases de motivation (une par séance, stable pour une même séance) et confettis (sauf mouvement réduit).
const MOTIVATION=Object.freeze(["Séance bouclée. Tu viens de voter pour la personne que tu veux devenir.", "Une de plus au compteur. La régularité fait le reste.", "Le plus dur était de commencer. Tu l’as fait.", "Ton futur toi te remercie déjà.", "Pas de raccourci, juste du travail. Bravo.", "Tu n’as pas trouvé le temps, tu l’as pris.", "Chaque série compte. Celles d’aujourd’hui aussi.", "Discipline : 1. Excuses : 0.", "Tu progresses même quand ça ne se voit pas encore.", "Tes muscles se construisent maintenant, pendant la récupération.", "Mission accomplie. Mange bien, dors bien.", "Encore une brique posée.", "Le travail régulier finit toujours par payer.", "Tu as tenu parole envers toi-même.", "Ce n’est plus la motivation qui t’amène ici, c’est l’habitude.", "Aujourd’hui, tu n’as pas fait mieux que rien : tu as fait le travail.", "Petit à petit, charge après charge.", "Fier de toi ? Tu peux l’être.", "La séance est finie, la progression continue.", "Tu viens de prouver que tu en es capable.", "Un jour de plus dans la bonne direction.", "Les résultats suivent ceux qui ne lâchent pas.", "Sueur investie, progrès à venir.", "Tu as fait ta part. Laisse la récupération faire la sienne.", "Rien ne remplace le travail fait. Et il est fait.", "Tu es plus fort qu’au début du cycle.", "Encore une séance que personne ne pourra t’enlever.", "Un physique se construit une séance à la fois. Celle-ci est faite.", "Le canapé a perdu aujourd’hui.", "Bien joué. Prochaine étape : la prochaine séance.", "Tu n’attends pas d’être prêt, tu avances.", "Une habitude se gagne séance après séance. Celle-ci en fait partie.", "Tes efforts d’aujourd’hui sont tes résultats de demain.", "Force et patience : tu as les deux.", "Ton corps s’adapte à ce que tu lui demandes. Continue de demander.", "Tu as coché la case la plus importante de la journée.", "Pas parfait, mais fait. C’est ce qui compte.", "Tu viens d’ajouter une ligne à ton histoire.", "Garde ce rythme, il te mène loin.", "L’élan est de ton côté. Ne le lâche pas.", "Tu as choisi l’effort plutôt que l’excuse.", "Aujourd’hui compte. Tu l’as rendu utile.", "Bravo. Maintenant, récupère comme un pro.", "La progression aime la répétition. Tu lui en as donné.", "Ce que tu fais régulièrement finit par se voir.", "Tu viens de rendre la prochaine séance plus facile.", "Une séance de plus, une raison de plus d’être fier.", "Les grandes transformations sont faites de séances comme celle-là.", "Tu as montré à ta flemme qui commande.", "Séance validée. Hydrate-toi, tu l’as mérité."]);
const seedOf=s=>{let h=2166136261;for(const c of String(s||''))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const motivation=id=>MOTIVATION[seedOf(id)%MOTIVATION.length];
const CONFETTI_COLORS=['var(--accent)','#9BE15D','#F2C14E','#E8735A','#5FA8D3','var(--accent-deep)'];
function confetti(id,count=48){let h=seedOf(id)||1;const r=()=>{h=Math.imul(h^(h>>>15),2246822507)>>>0;h^=h>>>13;return (h%1000)/1000};
 let out='<div class="v2-confetti" aria-hidden="true">';for(let i=0;i<count;i++)out+='<i style="--x:'+(r()*100).toFixed(1)+'%;--dx:'+((r()-.5)*40).toFixed(0)+'vw;--d:'+(1.6+r()*1.6).toFixed(2)+'s;--delay:'+(r()*.5).toFixed(2)+'s;--r:'+Math.round(r()*720-360)+'deg;--c:'+CONFETTI_COLORS[i%CONFETTI_COLORS.length]+';--w:'+(6+Math.round(r()*6))+'px"></i>';return out+'</div>'}
function summary({workout,pending=0,refused=0,local=false,userExercises=[],records=[],compare=[],streak=0,celebrate=false}={}){
 const list=ordered(workout),done=list.reduce((n,e)=>n+e.sets.filter(s=>s.completed).length,0);
 const vol=list.reduce((n,e)=>n+e.sets.filter(s=>s.completed&&s.weight!=null&&s.reps!=null).reduce((a,s)=>a+s.weight*s.reps,0),0);
 const min=Math.round((workout.duration_seconds||0)/60),minTxt=(workout.duration_seconds||0)<60?'< 1':String(min);
 return (celebrate?confetti(workout.id):'')+'<section class="v2-summary'+(celebrate?' is-celebrating':'')+'"><div class="v2-done-mark">'+icon('check')+'</div><h1 class="v2-hello">Séance terminée</h1><p class="v2-motivation">'+esc(motivation(workout.id))+'</p><dl class="v2-figures v2-figures--dark"><div><b>'+minTxt+' min</b> <span>d’effort</span></div><div><b>'+plural(done,'série validée','séries validées').replace(/^(\d+) /,'$1</b> <span>')+'</span></div><div><b>'+Math.round(vol).toLocaleString('fr-FR')+'</b> <span>kg soulevés</span></div></dl>'
  +(records.length?'<ul class="v2-records">'+records.map(r=>'<li>'+icon('trophy','v2-ic v2-ic--sm')+'<span>Nouveau record : '+recordText(r,userExercises)+'</span></li>').join('')+'</ul>':'')
  +(streak>=2?'<p class="v2-streak">'+icon('flame','v2-ic v2-ic--sm')+'<span><b>'+streak+(streak>1?'e':'re')+' semaine d’affilée</b> avec au moins une séance.</span></p>':'')
  +(compare.length?'<h2 class="v2-card-title">Par rapport à la dernière fois</h2><ul class="v2-compare">'+compare.map(c=>'<li class="'+(c.diff>0?'is-up':'is-down')+'"><span>'+esc(nameOf(c.key,userExercises))+'</span><b>'+(c.diff>0?'+':'−')+(c.kind==='kg'?kg(Math.abs(c.diff))+' kg':c.kind==='min'?Math.abs(c.diff)+' min':c.kind==='s'?Math.abs(c.diff)+' s':plural(Math.abs(c.diff),'rép.','rép.'))+'</b></li>').join('')+'</ul>':'')
  +'<button type="button" class="v2-btn v2-btn--ghost" data-action="share-summary">'+icon('share')+'Partager ma séance</button><ul class="v2-sum-list">'+list.map(e=>{const d=e.sets.filter(s=>s.completed).length;return '<li><span>'+esc(nameOf(e.exercise_key,userExercises))+'</span><small>'+(e.status==='skipped'?'passé':d+'/'+e.sets.length)+'</small></li>'}).join('')+'</ul>'
  +'<button type="button" class="v2-btn v2-btn--ghost" data-action="v2-cardio-open" data-workout="'+esc(workout.id)+'">'+icon('plus')+'Ajouter du cardio</button><p class="v2-sync" role="status">'+(refused?'Une partie a été refusée par le serveur : elle reste sur ce téléphone. Réessaie avec le bouton en haut de l’écran.':pending?'Enregistrée sur ce téléphone, envoi en attente.':local?'Enregistrée sur ce téléphone.':'Enregistrée.')+'</p><button type="button" class="v2-btn v2-btn--big" data-action="v2-close-summary">Retour à l’accueil</button></section>';
}

function chart(points,metric){
 const vals=points.map(p=>p[metric]).filter(v=>v!=null);if(vals.length<1)return '';
 const max=Math.max(...vals)*1.15||1,W=340,H=180,x=i=>24+i*((W-48)/Math.max(1,points.length-1)),y=v=>H-24-(v/max)*(H-48);
 const pts=points.map((p,i)=>p[metric]==null?null:[x(i),y(p[metric])]).filter(Boolean);
 return '<svg class="v2-chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Évolution par séance"><line x1="24" y1="'+(H-24)+'" x2="'+(W-24)+'" y2="'+(H-24)+'"/>'+(pts.length>1?'<polyline points="'+pts.map(p=>p.map(n=>n.toFixed(1)).join(',')).join(' ')+'"/>':'')+pts.map(p=>'<circle cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="4"/>').join('')
  // Valeurs et dates lisibles : première et dernière séance étiquetées.
  +labelAt(points,metric,x,y,0,'start')+(points.length>1?labelAt(points,metric,x,y,points.length-1,'end'):'')+'</svg>'
  +(vals.length<2?'<p class="v2-muted v2-center">Encore une séance pour voir ta courbe.</p>':'');
}
function labelAt(points,metric,x,y,i,anchor){
 const p=points[i];if(!p||p[metric]==null)return '';
 const v=metric==='volume'?fmtKgShort(p[metric]):metric==='weight'?kg(p[metric])+' kg':p[metric]+' rép.';
 const d=p.date?new Date(p.date).toLocaleDateString('fr-FR',{day:'numeric',month:'short'}):'';
 return '<text class="v2-chart-val" x="'+x(i).toFixed(1)+'" y="'+(y(p[metric])-10).toFixed(1)+'" text-anchor="'+anchor+'">'+esc(v)+'</text>'+(d?'<text class="v2-chart-date" x="'+x(i).toFixed(1)+'" y="174" text-anchor="'+anchor+'">'+esc(d)+'</text>':'');
}
const fmtKgShort=v=>v>=1000?(v/1000).toLocaleString('fr-FR',{maximumFractionDigits:1})+' t':Math.round(v).toLocaleString('fr-FR')+' kg';

const MON=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
// Activités cardio récentes : un appui pour modifier ou supprimer.
function cardioLogs(list){
 if(!list?.length)return '';
 return '<section class="v2-card"><h2 class="v2-card-title">Activités cardio</h2><ul class="v2-hist">'+list.slice(0,10).map(c=>'<li><button type="button" class="v2-opt" data-action="v2-cardio-edit" data-id="'+esc(c.id)+'"><span><b>'+esc(cardioName(c.type))+' · '+Number(c.minutes)+' min</b><small>'+esc(dayText(c.done_on+'T12:00:00'))+'</small></span>'+icon('right','v2-ic v2-ic--sm')+'</button></li>').join('')+'</ul></section>';
}
function cardioBlock(weeks){
 if(!weeks?.length)return '';
 const total=weeks.reduce((n,w)=>n+w.minutes,0),max=Math.max(1,...weeks.map(w=>w.minutes));
 if(!total)return ''; // rien à montrer tant qu'aucun cardio n'est noté
 // Même graphique que le volume : une colonne par semaine (lundi), minutes au-dessus, cette semaine en couleur.
 const label=(w,i)=>{const [,m,d]=w.week.split('-').map(Number);return d+(i===0||d<=7?' '+MON[m-1]:'')};
 const cur=weeks.at(-1);
 return '<section class="v2-card v2-volume"><h2 class="v2-card-title">Cardio</h2>'
  +'<div class="v2-bars" role="img" aria-label="Cardio des '+weeks.length+' dernières semaines, cette semaine '+cur.minutes+' minutes">'+weeks.map((w,i)=>'<div><b class="v2-bar-val">'+(w.minutes?w.minutes:'')+'</b><span class="'+(i===weeks.length-1?'is-now':'')+'" style="height:'+Math.max(4,Math.round(w.minutes/max*96))+'px"></span><small>'+esc(label(w,i))+'</small></div>').join('')+'</div>'
  +'<p class="v2-muted">En minutes · '+total+' min sur '+weeks.length+' semaines · cette semaine : '+cur.minutes+' min</p></section>';
}
const WD=['dim.','lun.','mar.','mer.','jeu.','ven.','sam.'];
function dayText(iso){const d=new Date(iso);return Number.isNaN(d.getTime())?'':WD[d.getDay()]+' '+d.getDate()+' '+MON[d.getMonth()]}
// Sans charge notée : seulement les répétitions (jamais « 0 kg »).
const setText=(s,key,ux=[])=>{const k=kindOf(key,ux);return k==='cardio'?(s.reps??'—')+' min'+(s.distance_km!=null?' · '+km(s.distance_km):''):k==='hold'?(s.reps??'—')+' s':s.weight==null||k==='reps'?(s.reps??'—')+' reps':kg(s.weight)+' × '+(s.reps??'—')};
// Ligne d'un exercice dans le programme : « 3 × 8 à 12 rép. », « 2 × 30 à 45 s », « 1 × 20 min ».
const planText=(e,ux=[])=>kindOf(e.exercise_key,ux)==='cardio'?(Number(e.sets)>1?e.sets+' × ':'')+cardioMin(e)+' min':e.sets+' × '+reps(e.reps_min,e.reps_max)+unit(e.exercise_key,ux)+(globalThis.SteroidCatalogue?.sidesOf?.(e.exercise_key)===2?' par côté':'');
function diffText(d){
 if(!d)return '';
 if(d.weight)return '<span class="v2-diff'+(d.weight>0?' is-up':'')+'">'+(d.weight>0?'+':'−')+kg(Math.abs(d.weight))+' kg</span>';
 if(d.reps)return '<span class="v2-diff'+(d.reps>0?' is-up':'')+'">'+(d.reps>0?'+':'−')+plural(Math.abs(d.reps),'rép.','rép.')+'</span>';
 return '<span class="v2-diff">=</span>';
}
const recordText=(r,ux)=>esc(nameOf(r.key,ux))+' : '+kg(r.weight)+' kg × '+r.reps+(r.kind==='reps'?' (+'+plural(r.delta,'répétition','répétitions')+')':' (+'+kg(r.delta)+' kg)');
function tabs(tab){return '<div class="v2-seg v2-seg--3" role="group" aria-label="Affichage">'+[['summary','Résumé'],['sessions','Séances'],['body','Corps']].map(([v,t])=>'<button type="button" data-action="v2-progress-tab" data-tab="'+v+'" aria-pressed="'+(tab===v)+'">'+t+'</button>').join('')+'</div>'}
function sessionsHTML(list,open,userExercises,records){
 const s=open&&list.find(x=>x.id===open);
 if(s){
  return '<button type="button" class="v2-link v2-back" data-action="v2-history-close">'+icon('left','v2-ic v2-ic--sm')+'Toutes les séances</button>'
   +'<section class="v2-card"><p class="v2-muted">'+esc(dayText(s.date))+'</p><h2 class="v2-card-title">'+esc(s.title)+'</h2><p class="v2-muted">'+[durTxt(s),plural(s.sets,'série validée','séries validées'),Math.round(s.volume).toLocaleString('fr-FR')+' kg'].filter(Boolean).join(' · ')+'</p>'
   +(records?.length?'<ul class="v2-records">'+records.map(r=>'<li>'+icon('trophy','v2-ic v2-ic--sm')+'<span>Record : '+recordText(r,userExercises)+'</span></li>').join('')+'</ul>':'')+'</section>'
   +(s.exercises.length?'<ul class="v2-sum-list">'+s.exercises.map(e=>'<li class="v2-hist-ex"><span><b>'+esc(nameOf(e.key,userExercises))+'</b>'+(e.from?'<small>à la place de '+esc(nameOf(e.from,userExercises))+'</small>':'')+'</span><small>'+e.sets.map(x=>setText(x,e.key,userExercises)).join(' · ')+'</small></li>').join('')+'</ul>':'<p class="v2-card v2-empty">Aucune série validée dans cette séance.</p>')
   +(s.cardio.length?'<p class="v2-muted">Cardio : '+s.cardio.map(c=>esc(cardioName(c.type))+' '+c.minutes+' min').join(', ')+'</p>':'');
 }
 if(!list.length)return '<p class="v2-card v2-empty">Tes séances terminées apparaîtront ici.</p>';
 return '<ul class="v2-hist">'+list.slice(0,60).map(x=>'<li><button type="button" class="v2-opt" data-action="v2-history-open" data-id="'+esc(x.id)+'"><span><b>'+esc(x.title)+'</b><small>'+esc(dayText(x.date))+' · '+[durTxt(x),plural(x.sets,'série','séries')].filter(Boolean).join(' · ')+(x.cardio.length?' · cardio':'')+'</small></span>'+icon('right','v2-ic v2-ic--sm')+'</button></li>').join('')+'</ul>';
}
// Régularité : semaines d'affilée et calendrier du mois (jours entraînés pleins, aujourd'hui entouré).
const MONTH_NAMES=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
function regularityCard(r){
 if(!r||!r.total)return '';
 const first=(new Date(r.year,r.month,1).getDay()+6)%7,n=new Date(r.year,r.month+1,0).getDate(),done=new Set(r.days);
 let cells='';for(let i=0;i<first;i++)cells+='<i></i>';
 for(let d=1;d<=n;d++)cells+='<i class="'+(done.has(d)?'is-done':'')+(d===r.today?' is-today':'')+'" aria-label="'+d+' '+MONTH_NAMES[r.month]+(done.has(d)?', séance faite':'')+'">'+d+'</i>';
 return '<section class="v2-card v2-regular"><div class="v2-regular-head"><span class="v2-streak-big">'+icon('flame')+'<b>'+r.streak+'</b></span><span><b>'+(r.streak>1?r.streak+' semaines d’affilée avec une séance':r.streak===1?'1 semaine':'Nouvelle série à lancer')+'</b><small>'+plural(r.days.length,'séance','séances')+' en '+MONTH_NAMES[r.month]+'</small></span></div>'
  +'<div class="v2-cal" role="img" aria-label="Calendrier de '+MONTH_NAMES[r.month]+' : '+plural(r.days.length,'jour entraîné','jours entraînés')+'"><span>L</span><span>M</span><span>M</span><span>J</span><span>V</span><span>S</span><span>D</span>'+cells+'</div></section>';
}
// Page Progrès : Résumé (dernier record, volume par semaine, régularité, à relancer, détail par muscle), Séances, Corps.
function progress({regularity=null,progress,selected,metric='weight',userExercises=[],cardio=null,tab='summary',history=null,advice=null,sessions=[],open=null,records=[],truncated=false,cardioList=[],body='',summary=null}={}){
 let html='<section class="v2-progress"><h1 class="v2-hello">Tes progrès</h1>'+tabs(tab);
 if(tab==='body')return html+body+'</section>';
 if(tab==='sessions')return html+regularityCard(regularity)+sessionsHTML(sessions,open,userExercises,records)+(open?'':cardioLogs(cardioList))+'</section>';
 const d=summary||{};
 if(!Object.keys(progress?.byKey||{}).length&&!(d.volume||[]).some(x=>x.volume))return html+'<p class="v2-card v2-empty">Ton résumé apparaîtra après tes premières séries validées.</p>'+gridCard(d.grid)+cardioBlock(cardio)+'</section>';
 html+=recordHero(d.record,userExercises)+volumeCard(d.volume,d.cycleLine)+gridCard(d.grid)+stalledCard(d.stalled,userExercises);
 html+=muscleBlock({progress,selected,metric,userExercises,history,advice,truncated,muscles:d.muscles||[],muscle:d.muscle,others:d.others||[]});
 html+='<p class="v2-muted">Seules les séries validées comptent. Un exercice remplacé garde son propre historique.</p>'+cardioBlock(cardio)+'</section>';
 return html;
}
const pct=(a,b)=>b>0?Math.round((a-b)/b*100):null;
function recordHero(r,userExercises){
 if(!r)return '';
 const delta=r.kind==='weight'?'+'+kg(r.delta)+' kg par rapport à ton ancien record':'+'+plural(r.delta,'répétition','répétitions')+' à la même charge';
 return '<section class="v2-record-hero"><span class="v2-record-kicker">Dernier record · '+esc(dayText(r.date))+'</span><span class="v2-record-name">'+esc(nameOf(r.key,userExercises))+'</span><span class="v2-record-value">'+kg(r.weight)+' kg <small>× '+r.reps+'</small></span><span class="v2-record-delta">'+esc(delta)+'</span></section>';
}
function volumeCard(weeks=[],line=''){const f0=weeks.findIndex(w=>w.volume>0);if(f0>0)weeks=weeks.slice(f0);
 if(!weeks.length||!weeks.some(w=>w.volume))return '';
 // Tendance sur des semaines complètes : la semaine passée contre celle d'avant (la semaine en cours vient parfois de commencer).
 const max=Math.max(...weeks.map(w=>w.volume),1),cur=weeks.at(-1),prev=weeks.at(-2),before=weeks.at(-3),p=prev&&before?pct(prev.volume,before.volume):null;
 const label=t=>{const x=new Date(t);return x.getDate()+(x.getDate()<=7||t===weeks[0].week?' '+MON[x.getMonth()]:'')};
 return '<section class="v2-card v2-volume"><div class="v2-card-row"><h2 class="v2-card-title">Volume par semaine</h2>'+(p!=null?'<span class="v2-volume-trend'+(p<0?' is-down':'')+'">'+'Semaine passée : '+(p>0?'+':p<0?'−':'')+Math.abs(p)+' % vs la précédente</span>':'')+'</div>'
  +'<div class="v2-bars" role="img" aria-label="Volume des '+weeks.length+' dernières semaines, cette semaine '+Math.round(cur.volume).toLocaleString('fr-FR')+' kg">'+weeks.map((w,i)=>'<div><b class="v2-bar-val">'+fmtKg(w.volume)+'</b><span class="'+(i===weeks.length-1?'is-now':'')+'" style="height:'+Math.max(4,Math.round(w.volume/max*96))+'px"></span><small>'+esc(label(w.week))+'</small></div>').join('')+'</div>'
  +'<p class="v2-muted">Cette semaine : '+Math.round(cur.volume).toLocaleString('fr-FR')+' kg'+(line?' · '+esc(line):'')+'</p></section>';
}
// Régularité : une ligne par semaine (lundi → dimanche), les 4 dernières semaines.
function gridCard(g){
 if(!g)return '';
 return '<section class="v2-card v2-grid-card"><div class="v2-card-row"><h2 class="v2-card-title">Régularité</h2><span class="v2-grid-streak">'+(g.streak>1?g.streak+' semaines d’affilée avec une séance':g.streak===1?'1 semaine':'Nouvelle série à lancer')+'</span></div>'
  +'<div class="v2-grid" role="img" aria-label="'+plural(g.count,'séance','séances')+' sur les 4 dernières semaines">'+g.weeks.flat().map(c=>'<i class="'+(c.done?'is-done':'')+(c.today?' is-today':'')+(c.future?' is-future':'')+'"></i>').join('')+'</div>'
  +'<p class="v2-muted">Une ligne par semaine, du lundi au dimanche. Le calendrier du mois est dans Séances.</p></section>';
}
function stalledCard(list=[],userExercises){
 if(!list.length)return '';
 return '<section class="v2-card v2-stalled"><h2 class="v2-card-title">À relancer</h2><p class="v2-muted">Pas de progrès sur les '+list[0].sessions+' dernières séances.</p><ul>'+list.slice(0,3).map(x=>'<li><span><b>'+esc(nameOf(x.key,userExercises))+'</b><small>'+esc(setText(x.best,x.key,userExercises))+(x.advice?' · '+esc(x.advice):'')+'</small></span><button type="button" class="v2-link" data-action="v2-progress-ex" data-key="'+esc(x.key)+'">Voir</button></li>').join('')+'</ul></section>';
}
// Détail par muscle : pastilles, exercice principal (courbe, mesure, conseil), autres exercices, séance par séance.
function muscleBlock({progress,selected,metric,userExercises,history,advice,truncated,muscles,muscle,others}){
 const key=selected;if(!key||!progress?.byKey?.[key])return '';
 const points=progress.byKey[key],rec=history?.key===key&&!truncated?history.record:null,tm=kindOf(key,userExercises)!=='load',noWeight=!points.some(p=>p.weight!=null);
 if(noWeight&&metric==='weight')metric='reps'; // exercice sans charge : la courbe des répétitions
 let h='<h2 class="v2-section-title" id="v2-par-muscle">Par muscle</h2><div class="v2-chips" role="group" aria-label="Muscle">'+muscles.map(m=>'<button type="button" data-action="v2-muscle" data-muscle="'+esc(m)+'" aria-pressed="'+(m===muscle)+'">'+esc(m)+'</button>').join('')+'</div>';
 const first=points[0],last=points.at(-1),dw=first&&last&&first.weight!=null&&last.weight!=null&&points.length>1?Number((last.weight-first.weight).toFixed(2)):null;
 h+='<section class="v2-card v2-muscle-ex"><div class="v2-card-row"><span><b class="v2-muscle-name">'+esc(nameOf(key,userExercises))+'</b><small class="v2-muted">'+(rec?'Meilleure série : '+esc(rec.weight!=null&&!tm?kg(rec.weight)+' kg × '+rec.reps:setText(rec,key,userExercises)):plural(points.length,'séance','séances'))+'</small></span>'+(dw?'<span class="v2-volume-trend'+(dw<0?' is-down':'')+'">'+(dw>0?'+':'−')+kg(Math.abs(dw))+' kg</span>':'')+'</div>'
  +(tm||noWeight?'':'<div class="v2-seg" role="group" aria-label="Mesure">'+[['weight','Charge'],['reps','Répétitions'],['volume','Volume']].map(([v,t])=>'<button type="button" data-action="v2-metric" data-metric="'+v+'" aria-pressed="'+(metric===v)+'">'+t+'</button>').join('')+'</div>')
  +(chart(points,tm?'reps':metric)||'<p class="v2-muted">Pas encore de valeur pour cette mesure.</p>')
  +(advice?'<div class="v2-advice-inline">'+icon('coach','v2-ic v2-ic--sm')+'<p><b>Prochaine fois :</b> '+esc(advice.text)+'</p></div>':'')+'</section>';
 if(others.length)h+='<section class="v2-card v2-others"><h2 class="v2-card-title">Autres exercices'+(muscle?' · '+esc(muscle.toLowerCase()):'')+'</h2>'+others.map(o=>'<button type="button" class="v2-other" data-action="v2-progress-ex" data-key="'+esc(o.key)+'"><span>'+esc(nameOf(o.key,userExercises))+'</span><b>'+esc(o.best?setText(o.best,o.key,userExercises):'—')+'</b></button>').join('')+'</section>';
 const entries=history?.key===key?history.entries.slice(0,5):[];
 if(entries.length)h+='<section class="v2-card"><h2 class="v2-card-title">Séance par séance</h2><ul class="v2-compare">'+entries.map(e=>'<li><div><b>'+esc(dayText(e.date))+'</b>'+(e.from?'<small>à la place de '+esc(nameOf(e.from,userExercises))+'</small>':'')+'</div><span>'+e.sets.map(x=>setText(x,e.key,userExercises)).join(' · ')+'</span>'+diffText(e.diff)+'</li>').join('')+'</ul></section>';
 return h;
}

// ----- Bilan de fin de cycle (lot 6) -----
function reviewCard({proposal=false}={}){
 if(proposal)return '<section class="v2-card v2-review-cta"><h2 class="v2-card-title">'+icon('trophy','v2-ic v2-ic--sm')+'Ton prochain cycle est prêt</h2><p class="v2-muted">Il n’est pas encore actif. Relis-le et valide-le quand tu veux.</p><button type="button" class="v2-btn" data-action="v2-proposal-open">Voir le programme proposé</button></section>';
 return '<section class="v2-card v2-review-cta"><h2 class="v2-card-title">'+icon('trophy','v2-ic v2-ic--sm')+'Ton cycle est terminé</h2><p class="v2-muted">Fais le bilan et prépare le cycle suivant. Rien ne change tant que tu n’as pas validé.</p><button type="button" class="v2-btn" data-action="v2-review">Voir mon bilan</button></section>'}
// Générateur v3 disponible pour un cycle créé avant : proposé, jamais imposé.
function upgradeCard(){return '<section class="v2-card v2-review-cta v2-upgrade"><h2 class="v2-card-title">'+icon('coach','v2-ic v2-ic--sm')+'Nouveau générateur de programme</h2><p class="v2-muted">Il tient compte de toutes tes réponses : sommeil, zones à ménager, matériel, priorités. Ton programme actuel ne change pas tant que tu n’as pas validé.</p><div class="v2-row"><button type="button" class="v2-btn" data-action="v2-upgrade">Voir mon nouveau programme</button><button type="button" class="v2-btn v2-btn--ghost" data-action="v2-upgrade-later">Plus tard</button></div></section>'}
// « Pourquoi ce programme » : les raisons du générateur, repliées par défaut.
function whyCard(reasons=[]){if(!reasons.length)return '';return '<details class="v2-card v2-why"><summary class="v2-why-head"><b>Pourquoi ce programme</b><small>'+reasons.length+' raison'+(reasons.length>1?'s':'')+'</small></summary><ul class="v2-bullets">'+reasons.map(r=>'<li>'+esc(r.text)+'</li>').join('')+'</ul></details>'}
const listBlock=(title,items)=>items.length?'<section class="v2-card"><h2 class="v2-card-title">'+title+'</h2><ul class="v2-bullets">'+items.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></section>':'';
function review({review:r,userExercises=[]}={}){
 const rec=r.recommendation,evo=[...r.evolutions].sort((a,b)=>(b.weight??0)-(a.weight??0)).slice(0,6);
 const one=(x,key)=>setText(x,key,userExercises);
 return '<section class="v2-progress v2-review"><button type="button" class="v2-link v2-back" data-action="v2-review-close">'+icon('left','v2-ic v2-ic--sm')+'Accueil</button><h1 class="v2-hello">Bilan du cycle</h1>'
  +'<dl class="v2-figures v2-figures--dark"><div><b>'+r.done+'/'+r.planned+'</b> <span>séances faites</span></div><div><b>'+r.weeks+'</b> <span>'+(r.weeks>1?'semaines':'semaine')+'</span></div><div><b>'+(r.hard==null?'—':r.hard+' %')+'</b> <span>séries « Dur »</span></div></dl>'
  +listBlock('Points forts',r.strengths)+listBlock('À améliorer',r.improve)+listBlock('Ce qui change au cycle suivant',r.changes||[])
  +(evo.length?'<section class="v2-card"><h2 class="v2-card-title">Évolution par exercice</h2><ul class="v2-compare">'+evo.map(e=>'<li><div><b>'+esc(nameOf(e.key,userExercises))+'</b></div><span>'+one(e.from,e.key)+icon('right','v2-ic v2-ic--sm')+one(e.to,e.key)+'</span>'+(e.weight?'<span class="v2-diff'+(e.weight>0?' is-up':'')+'">'+(e.weight>0?'+':'−')+kg(Math.abs(e.weight))+' kg</span>':e.reps?'<span class="v2-diff'+(e.reps>0?' is-up':'')+'">'+(e.reps>0?'+':'−')+Math.abs(e.reps)+' rép.</span>':'<span class="v2-diff">=</span>')+'</li>').join('')+'</ul></section>':'')
  +'<section class="v2-card v2-advice-card"><h2 class="v2-card-title">'+icon('coach','v2-ic v2-ic--sm')+'Ma recommandation : '+esc(rec.title.toLowerCase())+'</h2><p>'+esc(rec.text)+'</p></section>'
  +'<button type="button" class="v2-btn v2-btn--big" data-action="v2-review-next">Préparer le cycle suivant</button><p class="v2-muted">Tu pourras tout modifier avant de valider. Ton historique est conservé.</p></section>';
}
function selectField(name,label,options,value){return '<label class="v2-field-label" for="v2-next-'+name+'">'+label+'</label><select id="v2-next-'+name+'" class="v2-select" name="'+name+'">'+options.map(([v,t])=>'<option value="'+esc(v)+'"'+(String(v)===String(value??'')?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select>'}
function nextForm({answers={},weeks=6,methods={},recommendation=null}={}){
 const E=globalThis.NolsEngine,opt=k=>(E?.steps||[]).flatMap(s=>s.fields).find(f=>f.key===k)?.options||[];
 return '<section class="v2-progress v2-review"><button type="button" class="v2-link v2-back" data-action="v2-review">'+icon('left','v2-ic v2-ic--sm')+'Bilan</button><h1 class="v2-hello">Cycle suivant</h1>'
  +'<p class="v2-muted">Seulement ce qui a pu changer. '+(recommendation?.code&&recommendation.code!=='keep'?'Ma recommandation est déjà appliquée.':'')+'</p>'
  +'<form class="v2-create v2-next-form" data-v2-next>'
  +selectField('daysCount','Séances par semaine',opt('daysCount'),answers.daysCount)
  +selectField('duration','Durée par séance',opt('duration'),answers.duration)
  +selectField('method','Méthode',[['auto','Choix automatique'],...Object.entries(methods).map(([k,v])=>[k,v.name])],answers.method||'auto')
  +selectField('goal','Objectif',opt('goal'),answers.goal)
  +selectField('level','Expérience',opt('level'),answers.level)
  +selectField('equipment','Lieu / équipement',opt('equipment'),answers.equipment)
  +selectField('weeks','Durée du cycle',[['6','6 semaines'],['7','7 semaines'],['8','8 semaines']],weeks)
  +'<label class="v2-field-label" for="v2-next-avoid">Exercices à éviter</label><input id="v2-next-avoid" class="v2-select" name="avoid" maxlength="200" value="'+esc(answers.avoid||'')+'" placeholder="Ex. tractions, dips">'
  +'<button type="submit" class="v2-btn v2-btn--big">Voir le programme proposé</button></form></section>';
}
function proposal({cycle,userExercises=[],methods={}}={}){
 return '<section class="v2-progress v2-review"><button type="button" class="v2-link v2-back" data-action="v2-review-next">'+icon('left','v2-ic v2-ic--sm')+'Modifier</button><p class="v2-next-kicker v2-kicker--light">Proposé · pas encore actif</p><h1 class="v2-hello">'+esc(methods[cycle.method]?.name||'Nouveau cycle')+'</h1>'
  +'<p class="v2-muted">'+cycle.weeks+' semaines · '+plural(cycle.sessions_per_week,'séance','séances')+' par semaine · suite de '+plural(cycle.sessions.length,'séance','séances')+' en boucle.</p>'
  +cycle.sessions.map(s=>'<section class="v2-card v2-prog-session"><h2>'+esc(s.code+' · '+s.title)+'</h2><ol class="v2-prog-list">'+s.exercises.map(e=>'<li><div class="v2-prog-name"><b>'+esc(nameOf(e.exercise_key,userExercises))+'</b><small>'+esc(planText(e,userExercises))+(kindOf(e.exercise_key,userExercises)==='cardio'?'':' · repos '+restText(e.rest_seconds))+'</small></div></li>').join('')+'</ol></section>').join('')
  +'<button type="button" class="v2-btn v2-btn--big" data-action="v2-proposal-accept">Valider et démarrer ce cycle</button><button type="button" class="v2-btn v2-btn--ghost" data-action="v2-review-close">Plus tard</button><p class="v2-muted">Ton cycle actuel reste actif tant que tu n’as pas validé. Ton historique est conservé.</p></section>';
}

// ----- Rappels (lot 7) -----
const DAY_LETTERS=['L','M','M','J','V','S','D'],DAY_NAMES=['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'];
const hhmm=(h,m)=>String(h).padStart(2,'0')+':'+String(m).padStart(2,'0');
function remindersCard(r){
 if(!r)return '';
 let html='<section class="v2-card v2-prog-session v2-reminders"><h2>Rappels</h2>';
 if(r.blocker)return html+'<p class="v2-muted">'+esc(r.message||'')+'</p>'+(r.blocker==='account'?'<button type="button" class="v2-btn v2-btn--ghost" data-action="account">Créer un compte ou me connecter</button>':'')+'</section>';
 html+='<p class="v2-muted">'+(r.enabled?'Activés sur ce téléphone : '+hhmm(r.hour,r.minute)+', '+(r.days.length===7?'tous les jours':r.days.map(d=>DAY_NAMES[d]).join(', '))+'. Pas de rappel un jour où ta séance est déjà faite.':'Une notification à l’heure choisie, les jours choisis. Tu peux les couper quand tu veux.')+'</p>'
  +'<label class="v2-field-label" for="v2-rem-time">Heure</label><select id="v2-rem-time" class="v2-select" data-v2-rem-time>';
 for(let h=6;h<=22;h++)for(const m of [0,30])html+='<option value="'+h+':'+m+'"'+(h===r.hour&&m===r.minute?' selected':'')+'>'+hhmm(h,m)+'</option>';
 html+='</select><div class="v2-daypick" role="group" aria-label="Jours">'+DAY_LETTERS.map((l,d)=>'<button type="button" data-action="v2-rem-day" data-day="'+d+'" aria-pressed="'+r.days.includes(d)+'" aria-label="'+DAY_NAMES[d]+'">'+l+'</button>').join('')+'</div>';
 html+=r.enabled?'<div class="v2-row"><button type="button" class="v2-btn v2-btn--ghost" data-action="v2-rem-test">Tester</button><button type="button" class="v2-btn v2-btn--ghost" data-action="v2-rem-off">Désactiver</button></div>'
  :'<button type="button" class="v2-btn" data-action="v2-rem-on"'+(r.busy?' disabled':'')+'>Activer les rappels</button>';
 return html+'</section>';
}

// ----- Questionnaire : récapitulatif avant génération, puis présentation du programme (§4.2) -----
function recapCard({answers={},preview=null,methods={}}={}){
 const E=globalThis.NolsEngine,lab=(k,v)=>((E?.steps||[]).flatMap(s=>s.fields).find(f=>f.key===k)?.options||[]).find(o=>String(o[0])===String(v))?.[1]||v;
 const days=['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'];
 const freq=answers.planMode==='free'?plural(Number(answers.daysCount)||preview?.sessionsPerWeek||3,'séance','séances')+' par semaine, les jours que tu veux':plural(Number(answers.daysCount)||3,'séance','séances')+' par semaine'+(Array.isArray(preview?.preferredDays)&&preview.preferredDays.length?' ('+preview.preferredDays.map(d=>days[d]).join(', ')+')':'');
 const rows=[['Méthode',preview?methods[preview.method]?.name||preview.method:lab('method',answers.method)],['Fréquence',freq],['Durée du cycle',(preview?.weeks||6)+' semaines'],['Objectif',lab('goal',answers.goal)],['Durée par séance',durationText(answers,preview,lab)],['Matériel',lab('equipment',answers.equipment)]];
 return '<dl class="v2-recap">'+rows.filter(r=>r[1]).map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>'
  +(preview?.sessions?.length?'<h2 class="v2-card-title">Répartition des séances</h2><ol class="v2-recap-sessions">'+preview.sessions.map(s=>'<li><b>'+esc(s.title)+'</b><small>'+esc([(s.focus||[]).join(', '),plural(s.exercises.length,'exercice','exercices')].filter(Boolean).join(' · '))+'</small></li>').join('')+'</ol>'
   +'<p class="v2-muted">Les séances s’enchaînent dans cet ordre, quel que soit le jour.'+repsLine(preview)+' Quand tu atteins le haut de la fourchette, je te conseille d’augmenter la charge.</p>':'');
}
// Durée choisie = plafond ; durée estimée des séances générées (échauffement compris), pour expliquer l'écart.
function durationText(answers,preview,lab){
 const base=lab('duration',answers.duration),est=globalThis.NolsEngine?.estimatedMinutes,m=(preview?.sessions||[]).map(s=>est?est(s.exercises||[]):0).filter(Boolean);
 if(!m.length)return base;const lo=Math.min(...m),hi=Math.max(...m);
 return base+' au maximum · séances d’environ '+(lo===hi?lo+' min':'entre '+lo+' et '+hi+' min')+', échauffement compris';
}
// Fourchettes de répétitions réellement générées, par rôle (base / finition) ; le gainage, compté en secondes, est exclu.
function repsLine(preview){
 const ex=(preview?.sessions||[]).flatMap(s=>s.exercises),r=role=>{const l=ex.filter(e=>e.role===role&&e.repsMax<=20);return l.length?Math.min(...l.map(e=>e.repsMin))+' à '+Math.max(...l.map(e=>e.repsMax)):null};
 const b=r('base'),f=r('finition');
 return (b?' Exercices de base : '+b+' répétitions.':'')+(f?' Finitions : '+f+' répétitions.':'');
}
function programIntro({cycle,methods={}}={}){
 if(!cycle)return '';
 return '<section class="v2-card v2-intro"><p class="v2-next-kicker v2-kicker--light">Ton programme est prêt</p><h2 class="v2-card-title">'+esc(methods[cycle.method]?.name||'Ton cycle')+' · '+cycle.weeks+' semaines</h2><p>'+plural(cycle.sessions.length,'séance différente','séances différentes')+' en boucle, '+plural(cycle.sessions_per_week,'séance','séances')+' par semaine. Voici le détail : tu peux changer un exercice ou le nombre de séries à tout moment.</p><button type="button" class="v2-btn" data-action="intro-start">'+icon('play')+'C’est parti</button></section>';
}

// ----- Comment faire : pictogramme et consignes par type de mouvement -----
function moveInfo(key,userExercises=[]){const c=globalThis.SteroidCatalogue?.byKey(key)||userExercises.find(u=>u.key===key)||{};return {pattern:c.pattern,muscle:c.muscle}}
function howtoButton(key,userExercises=[]){
 const M=globalThis.SteroidMoves;if(!M)return '';const {pattern}=moveInfo(key,userExercises);
 return '<button type="button" class="v2-howto-btn" data-action="v2-howto" aria-label="Comment faire : '+esc(nameOf(key,userExercises))+'">'+(M.pic?M.pic(key,pattern,{size:56}):M.svg(pattern,{size:56}))+'<span>Comment faire</span></button>';
}
function howtoSheet({key,userExercises=[]}={}){
 const M=globalThis.SteroidMoves;if(!M||!key)return '';const {pattern,muscle}=moveInfo(key,userExercises),m=M.move(pattern);
 return '<div class="v2-sheet-wrap"><button type="button" class="v2-veil" data-action="v2-close-sheet" aria-label="Fermer"></button><section class="v2-sheet v2-howto" role="dialog" aria-modal="true" aria-label="Comment faire"><button type="button" class="v2-grab" data-action="v2-close-sheet" aria-label="Fermer (ou fais glisser vers le bas)"><i></i></button>'
  +'<div class="v2-howto-pic">'+(M.pic?M.pic(key,pattern,{size:200,anim:true}):M.svg(pattern,{size:180}))+'</div><h2>'+esc(nameOf(key,userExercises))+'</h2><p class="v2-muted">'+esc(m.label)+(muscle?' · '+esc(muscle):'')+'</p>'
  +'<ol class="v2-howto-cues">'+m.cues.map(c=>'<li>'+esc(c)+'</li>').join('')+'</ol>'
  +'<p class="v2-muted">Une douleur pendant l’exercice : arrête et demande conseil à un professionnel.</p><button type="button" class="v2-btn" data-action="v2-close-sheet">Compris</button></section></div>';
}

// Résultats seuls : la recherche les remplace à chaque frappe sans réafficher l'écran (pas de saccade ni de clavier qui saute).
function pickerResults({query='',results=[]}={}){
 return results.map(r=>{const e=r.entry||r;return '<button type="button" class="v2-opt" data-action="v2-pick" data-key="'+esc(e.key)+'"><span><b>'+esc(e.name)+'</b><small>'+esc(e.muscle||'')+' · '+(e.role==='base'?'Base':'Finition')+'</small></span></button>'}).join('')
  +(query&&!results.length?'<p class="v2-note">Aucun exercice trouvé.</p>':'');
}
function picker({query='',results=[],creating=false}={}){
 let html='<div class="v2-picker"><label class="v2-search">'+icon('search','v2-ic v2-ic--sm')+'<input type="search" data-v2-search placeholder="Chercher un exercice" value="'+esc(query)+'" aria-label="Chercher un exercice" autocomplete="off"></label><div class="v2-results" aria-live="polite">'
  +pickerResults({query,results})+'</div>';
 html+=creating?'<form class="v2-create" data-v2-create><label class="v2-field-label">Nom<input name="name" required maxlength="100" value="'+esc(query)+'"></label><label class="v2-field-label">Muscle principal<select name="muscle">'+['Pectoraux','Dos','Jambes','Épaules','Bras','Abdominaux','Cardio'].map(m=>'<option>'+m+'</option>').join('')+'</select></label><label class="v2-field-label">Mouvement<select name="pattern"><option value="push">Pousser</option><option value="pull">Tirer</option><option value="legs">Jambes</option><option value="iso">Isolation</option></select></label><button type="submit" class="v2-btn">Créer mon exercice</button></form>'
  :'<button type="button" class="v2-link" data-action="v2-create">'+icon('plus','v2-ic v2-ic--sm')+'Créer mon exercice</button>';
 return html+'</div>';
}

function programme({cycle,userExercises=[],picking=null,query='',results=[],creating=false,reminders=null,editing=0,open=[],cycleStatus=null,cardioOpen=false,reviewAvailable=true,reasons=[]}={}){
 let html='<section class="v2-progress"><h1 class="v2-hello">Mon programme</h1><p class="v2-muted">Ta suite de séances tourne en boucle'+(cycle?.weeks?' pendant '+cycle.weeks+' semaines':'')+'. Modifie ce que tu veux puis touche « Enregistrer » : rien ne change avant.</p>'+cycleBar(cycleStatus)+whyCard(reasons);
 for(const s of cycle?.sessions||[]){
  // Séance repliable : en-tête toujours visible (titre, muscles, nombre d'exercices), détail au toucher.
  const isOpen=open.includes(s.id);
  html+='<section class="v2-card v2-prog-session'+(isOpen?' is-open':'')+'"><button type="button" class="v2-prog-head" data-action="v2-prog-toggle" data-session="'+esc(s.id)+'" aria-expanded="'+isOpen+'" aria-controls="v2-prog-'+esc(s.id)+'"><span><b>'+esc(s.title)+'</b><small>'+esc([(s.focus||[]).join(', '),plural(s.exercises.length,'exercice','exercices')].filter(Boolean).join(' · '))+'</small></span>'+'<i class="v2-prog-chev">'+icon(isOpen?'up':'down','v2-ic v2-ic--sm')+'</i></button>';
  if(!isOpen){html+='</section>';continue}
  html+='<ol class="v2-prog-list" id="v2-prog-'+esc(s.id)+'">';
  s.exercises.forEach((e,k)=>{
   html+='<li><div class="v2-prog-move"><button type="button" class="v2-move" data-action="v2-move-ex" data-ce="'+esc(e.id)+'" data-dir="-1" aria-label="Monter '+esc(nameOf(e.exercise_key,userExercises))+'"'+(k===0?' disabled':'')+'>'+icon('up','v2-ic v2-ic--sm')+'</button><button type="button" class="v2-move" data-action="v2-move-ex" data-ce="'+esc(e.id)+'" data-dir="1" aria-label="Descendre '+esc(nameOf(e.exercise_key,userExercises))+'"'+(k===s.exercises.length-1?' disabled':'')+'>'+icon('down','v2-ic v2-ic--sm')+'</button></div><div class="v2-prog-name"><b>'+esc(nameOf(e.exercise_key,userExercises))+'</b><small>'+esc(planText(e,userExercises))+(kindOf(e.exercise_key,userExercises)==='cardio'?'':' · repos '+restText(e.rest_seconds))+'</small></div>'
    +progParams(e,userExercises)
    +'<div class="v2-prog-actions"><button type="button" class="v2-link" data-action="v2-edit-ex" data-ce="'+esc(e.id)+'">Changer</button><button type="button" class="v2-link v2-link--muted" data-action="v2-remove-ex" data-ce="'+esc(e.id)+'">Retirer</button></div></li>';
  });
  html+='</ol><button type="button" class="v2-btn v2-btn--ghost" data-action="v2-add-ex" data-session="'+esc(s.id)+'">'+icon('plus')+'Ajouter un exercice</button></section>';
 }
 const cc=cycle?.cardio||[];
 // Cardio en plus : replié par défaut (facultatif) ; signale une séance cardio déjà présente dans le programme.
 const cardioSession=(cycle?.sessions||[]).find(x=>/cardio/i.test(x.title||''));
 html+='<section class="v2-card v2-prog-session v2-cardio-card'+(cardioOpen?' is-open':'')+'"><button type="button" class="v2-prog-head" data-action="v2-cardio-toggle" aria-expanded="'+cardioOpen+'"><span><b>Cardio en plus</b><small>'+(cc.length?plural(cc.length,'objectif','objectifs')+' par semaine':'Facultatif')+'</small></span><i class="v2-prog-chev">'+icon(cardioOpen?'up':'down','v2-ic v2-ic--sm')+'</i></button>'
  +(cardioSession?'<p class="v2-cardio-none">Ton programme contient déjà une séance cardio ('+esc(cardioSession.title)+'). Ajoute du cardio en plus seulement si tu en veux davantage.</p>':'')
  +(cc.length?'<ul class="v2-prog-list">'+cc.map(c=>'<li><div class="v2-prog-name"><b>'+esc(cardioName(c.type))+' · '+Number(c.minutes)+' min · '+Number(c.per_week)+' fois par semaine</b></div><div class="v2-prog-actions"><button type="button" class="v2-link v2-link--muted" data-action="v2-cardio-plan-remove" data-id="'+esc(c.id)+'">Retirer</button></div></li>').join('')+'</ul>':'')
  +(cardioOpen?'<p class="v2-muted">Un objectif de cardio pour la semaine, en plus de tes séances (ex. 2 fois 30 min de marche). Tu le fais quand tu veux et tu le notes depuis l’accueil avec « Noter du cardio ».</p><p class="v2-cardio-add-title">'+(cc.length?'Ajouter un autre objectif':'Ajouter un objectif')+'</p>'+'<form class="v2-cardio-plan" data-v2-cardio-plan><label class="v2-cp-type"><span>Activité</span><select class="v2-select" name="type">'+CARDIO.map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')+'</select></label><label><span>Minutes</span><input class="v2-select" name="minutes" type="number" inputmode="numeric" min="1" max="600" value="30"></label><label><span>Par semaine</span><select class="v2-select" name="per_week">'+[1,2,3,4,5,6,7].map(n=>'<option value="'+n+'"'+(n===2?' selected':'')+'>'+n+' fois</option>').join('')+'</select></label><button type="submit" class="v2-btn v2-btn--ghost">'+icon('plus')+'Ajouter cet objectif</button></form>':'')+'</section>';
 html+=remindersCard(reminders);
 if(cycle)html+=reviewAvailable?'<button type="button" class="v2-btn v2-btn--ghost" data-action="v2-review">'+icon('trophy')+'Faire le bilan de ce cycle</button>':'<p class="v2-muted v2-center">'+icon('trophy','v2-ic v2-ic--sm')+' Bilan du cycle disponible en semaine '+(cycleStatus?.weeks||6)+'.</p>';
 if(picking)html+='<div class="v2-sheet-wrap"><button type="button" class="v2-veil" data-action="v2-close-sheet" aria-label="Fermer"></button><section class="v2-sheet" role="dialog" aria-modal="true" aria-label="Choisir un exercice"><button type="button" class="v2-grab" data-action="v2-close-sheet" aria-label="Fermer (ou fais glisser vers le bas)"><i></i></button><h2>'+(picking.ce?'Changer d’exercice':'Ajouter un exercice')+'</h2>'+picker({query,results,creating})+'</section></div>';
 // Barre d'enregistrement : visible dès la première modification, au-dessus de la navigation.
 if(editing)html+='<div class="v2-savebar" role="region" aria-label="Modifications du programme"><span><b>Non enregistré</b><small>Rien ne change avant.</small></span><button type="button" class="v2-btn v2-btn--ghost" data-action="v2-edit-cancel">Annuler</button><button type="button" class="v2-btn" data-action="v2-edit-save">Enregistrer</button></div>';
 return html+'</section>';
}

return {MOTIVATION,motivation,upgradeCard,whyCard,guideCard,recapSheet,skipSheet,pickerResults,cardioLogs,remindersCard,reviewCard,review,nextForm,proposal,cardioSheet,programme,home,chooser,session,machineSheet,moreSheet,idlePrompt,summary,progress,picker,clock,holdText,esc,recapCard,programIntro,howtoSheet};
});
