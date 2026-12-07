/* STEROID — suivi du corps : poids et 3 photos (face, côté, dos) par date, comparaison côte à côte.
 * Comptes seulement. Photos dans l'espace privé Supabase « body-photos » (<user_id>/<date>/<pose>-<horodatage>.jpg),
 * réduites et ré-encodées sur l'appareil (métadonnées retirées), affichées via des adresses blob: locales.
 * Dépendances injectées (API, redimensionnement, adresses d'images) : testé sous Node.
 * Conception : docs/superpowers/specs/2026-12-07-suivi-corps-design.md */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SteroidBody=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const POSES=[['front','Face'],['side','Côté'],['back','Dos']];
const PATH={front:'front_path',side:'side_path',back:'back_path'};
const DAYS=['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];
const MONTHS=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
function localDay(ms){const d=new Date(ms);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function dateLabel(iso,{year=false}={}){const [y,m,d]=String(iso).split('-').map(Number);return d+' '+MONTHS[m-1]+(year?' '+y:'')}
const kg=w=>w==null?'—':Number(w).toLocaleString('fr-FR',{maximumFractionDigits:1})+' kg';
// Poids saisi : virgule ou point, 30 à 300 kg, au dixième. Vide = pas de poids. NaN = saisie invalide.
function parseWeight(text){const t=String(text??'').trim().replace(',','.');if(!t)return null;const v=Number(t);if(!Number.isFinite(v)||v<30||v>300)return NaN;return Math.round(v*10)/10}
// Courbe du poids : un point par suivi, du plus ancien au plus récent.
function weightSeries(list){return [...(list||[])].filter(x=>x.weight!=null).sort((a,b)=>String(a.taken_on).localeCompare(String(b.taken_on))).map(x=>({date:x.taken_on,weight:Number(x.weight)}))}
const hasPhoto=x=>POSES.some(([p])=>x[PATH[p]]);

// Redimensionnement navigateur : côté long 1080 px, JPEG 0,82 (le ré-encodage retire lieu et appareil).
async function browserResize(file,{max=1080,quality=0.82}={}){
 const bmp=await createImageBitmap(file,{imageOrientation:'from-image'});
 const k=Math.min(1,max/Math.max(bmp.width,bmp.height)),w=Math.round(bmp.width*k),h=Math.round(bmp.height*k);
 const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(bmp,0,0,w,h);bmp.close?.();
 return await new Promise((ok,ko)=>c.toBlob(b=>b?ok(b):ko(Error('Photo illisible.')),'image/jpeg',quality));
}

function create({api,userId,storage,now=()=>Date.now(),uuid=()=>globalThis.crypto.randomUUID(),resize=browserResize,
 urlOf=b=>URL.createObjectURL(b),revoke=u=>{try{URL.revokeObjectURL(u)}catch{}},online=()=>globalThis.navigator?.onLine!==false,render=()=>{},notice=()=>{},confirm=async()=>true}){
 const K='nolsprog-body:'+(userId||'guest');
 const read=()=>{try{return JSON.parse(storage.getItem(K)||'null')}catch{return null}};
 const S={list:read()||[],loaded:false,loading:false,error:null,busy:false,view:'home',detail:null,compare:{a:null,b:null,pose:'front'},
  draft:{weight:'',photos:{front:null,side:null,back:null}}};
 const images=new Map(); // chemin → {url} | {promise}
 const persist=()=>{try{storage.setItem(K,JSON.stringify(S.list))}catch{}};
 const sorted=()=>[...S.list].sort((a,b)=>String(b.taken_on).localeCompare(String(a.taken_on)));
 const today=()=>localDay(now());

 async function load(){
  if(!api||!userId||S.loading)return;
  S.loading=true;
  try{S.list=await api.select('body_checkins?user_id=eq.'+userId+'&select=id,taken_on,weight,front_path,side_path,back_path&order=taken_on.desc&limit=520')||[];S.loaded=true;S.error=null;persist()}
  catch(e){S.error='Suivi indisponible pour le moment.'}
  finally{S.loading=false;render()}
 }
 // Image affichée : téléchargée une fois (session authentifiée), gardée en adresse blob: pendant la visite.
 function image(path){
  if(!path)return null;const hit=images.get(path);
  if(hit?.url)return hit.url;
  if(!hit&&api?.storage){const p=api.storage.download(path).then(b=>{images.set(path,{url:urlOf(b)});render()}).catch(()=>images.set(path,{failed:true}));images.set(path,{promise:p})}
  return null;
 }
 async function setPhoto(pose,file){
  if(!PATH[pose]||!file)return;
  try{const blob=await resize(file);const old=S.draft.photos[pose];if(old)revoke(old.url);S.draft.photos[pose]={blob,url:urlOf(blob)}}
  catch{notice('Photo illisible. Réessaie avec une autre photo.',true)}
  render();
 }
 function clearPhoto(pose){const old=S.draft.photos[pose];if(old)revoke(old.url);S.draft.photos[pose]=null;render()}
 function setWeight(text){S.draft.weight=String(text??'').slice(0,6)}
 // Enregistrer le suivi du jour : une pose non reprise garde sa photo ; une photo remplacée est effacée du stockage.
 async function save(){
  if(S.busy)return false;
  const weight=parseWeight(S.draft.weight),fresh=POSES.filter(([p])=>S.draft.photos[p]);
  if(Number.isNaN(weight)){notice('Poids invalide : entre 30 et 300 kg.',true);return false}
  if(weight==null&&!fresh.length){notice('Ajoute au moins une photo ou ton poids.',true);return false}
  if(!api||!userId){notice('Connecte-toi à ton compte pour garder ton suivi.',true);return false}
  if(!online()){notice('Pas de connexion : ton suivi n’est pas encore enregistré. Réessaie dès que tu as du réseau.',true);return false}
  S.busy=true;render();
  const date=today(),uploaded=[];
  try{
   await load();
   const existing=S.list.find(x=>x.taken_on===date)||null;
   const row={id:existing?.id||uuid(),user_id:userId,taken_on:date,weight:weight??existing?.weight??null,
    front_path:existing?.front_path||null,side_path:existing?.side_path||null,back_path:existing?.back_path||null};
   const replaced=[];
   for(const [p] of fresh){
    const path=userId+'/'+date+'/'+p+'-'+now()+'.jpg';
    await api.storage.upload(path,S.draft.photos[p].blob);uploaded.push(path);
    if(row[PATH[p]])replaced.push(row[PATH[p]]);row[PATH[p]]=path;
    images.set(path,{url:S.draft.photos[p].url}); // déjà sur l'appareil : pas de nouveau téléchargement
    S.draft.photos[p]=null;
   }
   await api.upsert('body_checkins',[row]);
   S.list=[row,...S.list.filter(x=>x.taken_on!==date)];persist();
   S.draft.weight='';
   if(replaced.length)api.storage.remove(replaced).catch(()=>{});
   notice('Suivi du '+dateLabel(date)+' enregistré.');
   return true;
  }catch(e){
   if(uploaded.length)api.storage.remove(uploaded).catch(()=>{});
   notice('Suivi non enregistré : '+(e.message||'réessaie dans un instant.'),true);return false;
  }finally{S.busy=false;render()}
 }
 async function remove(date){
  const x=S.list.find(r=>r.taken_on===date);if(!x||!api)return false;
  if(!await confirm('Les photos et le poids de ce jour seront effacés définitivement.',{title:'Supprimer le suivi du '+dateLabel(date)+' ?',ok:'Supprimer',cancel:'Garder'}))return false;
  try{
   const paths=POSES.map(([p])=>x[PATH[p]]).filter(Boolean);
   if(paths.length)await api.storage.remove(paths);
   await api.remove('body_checkins',x.id);
   S.list=S.list.filter(r=>r.id!==x.id);persist();S.view='home';S.detail=null;notice('Suivi supprimé.');return true;
  }catch(e){notice('Suppression impossible pour le moment.',true);return false}
  finally{render()}
 }
 function openCompare(){
  const withPhotos=sorted().filter(hasPhoto);
  S.compare={a:S.compare.a||withPhotos.at(-1)?.taken_on||null,b:S.compare.b||withPhotos[0]?.taken_on||null,pose:S.compare.pose||'front'};
  S.view='compare';
 }
 // Actions de l'onglet (data-action="v2-body-…").
 async function handle(action,d={}){
  switch(action){
   case 'v2-body-save':await save();return;
   case 'v2-body-clear':clearPhoto(d.pose);return;
   case 'v2-body-open':S.view='detail';S.detail=d.date;break;
   case 'v2-body-back':S.view='home';S.detail=null;break;
   case 'v2-body-delete':await remove(d.date);return;
   case 'v2-body-compare':openCompare();break;
   case 'v2-body-pose':if(d.pose==='all'||PATH[d.pose])S.compare.pose=d.pose;break;
   default:return;
  }
  render();
 }
 function change(kind,value){if(kind==='a'||kind==='b'){S.compare[kind]=value;render()}}

 // ---------- Écran ----------
 function shot(path,alt,cls='body-img'){const u=image(path);return path?(u?'<img class="'+cls+'" src="'+esc(u)+'" alt="'+esc(alt)+'">':'<span class="'+cls+' is-loading" role="img" aria-label="'+esc(alt)+' (chargement)"></span>'):'<span class="'+cls+' is-empty">Pas de photo</span>'}
 function chart(series){
  if(series.length<2)return series.length?'<p class="v2-muted">Ta courbe apparaîtra à partir de ton deuxième poids.</p>':'';
  const W=320,H=120,P=12,ws=series.map(s=>s.weight),lo=Math.min(...ws),hi=Math.max(...ws),span=Math.max(1,hi-lo);
  const x=i=>P+(W-2*P)*i/(series.length-1),y=w=>H-P-(H-2*P)*(w-lo)/span;
  const pts=series.map((s,i)=>x(i).toFixed(1)+','+y(s.weight).toFixed(1)).join(' ');
  const first=series[0],last=series.at(-1),diff=Math.round((last.weight-first.weight)*10)/10;
  return '<svg class="body-chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Poids : '+esc(kg(first.weight))+' le '+esc(dateLabel(first.date))+', '+esc(kg(last.weight))+' le '+esc(dateLabel(last.date))+'"><polyline points="'+pts+'" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>'
   +series.map((s,i)=>'<circle cx="'+x(i).toFixed(1)+'" cy="'+y(s.weight).toFixed(1)+'" r="3.5" fill="currentColor"/>').join('')+'</svg>'
   +'<p class="body-chart-legend"><span>'+esc(dateLabel(first.date))+' · '+esc(kg(first.weight))+'</span><b>'+(diff>0?'+':diff<0?'−':'')+esc(kg(Math.abs(diff)).replace(' kg',''))+' kg</b><span>'+esc(dateLabel(last.date))+' · '+esc(kg(last.weight))+'</span></p>';
 }
 function reminderCard(rem){
  if(!rem)return '';
  const on=rem.photo?.day!=null,day=on?rem.photo.day:0,time=pad(rem.photo?.hour??7)+':'+pad(rem.photo?.minute??30);
  let h='<section class="v2-card body-rem"><h2 class="v2-card-title">Rappel photo</h2>';
  if(rem.message&&!on)return h+'<p class="v2-muted">'+esc(rem.message)+'</p></section>';
  if(!on)return h+'<p class="v2-muted">Une notification le jour de ta photo, le matin à jeun.</p><button type="button" class="v2-btn v2-btn--ghost" data-action="v2-body-rem-on"'+(rem.busy?' disabled':'')+'>Activer le rappel photo</button></section>';
  const times=[];for(let hh=5;hh<=22;hh++)for(const mm of [0,30])times.push(pad(hh)+':'+pad(mm));if(!times.includes(time))times.push(time);
  return h+'<p class="v2-muted">Chaque '+DAYS[day].toLowerCase()+' à '+time.replace(':',' h ')+'. Pas de rappel si ton suivi du jour est déjà fait.</p>'
   +'<div class="body-days" role="group" aria-label="Jour du rappel">'+DAYS.map((t,i)=>'<button type="button" data-action="v2-body-rem-day" data-day="'+i+'" aria-pressed="'+(i===day)+'">'+t.slice(0,3)+'</button>').join('')+'</div>'
   +'<label class="v2-field-label" for="body-rem-time">Heure</label><select id="body-rem-time" class="v2-select" data-body-rem-time>'+times.sort().map(t=>'<option value="'+t+'"'+(t===time?' selected':'')+'>'+t.replace(':',' h ')+'</option>').join('')+'</select>'
   +'<button type="button" class="v2-link v2-link--muted" data-action="v2-body-rem-off"'+(rem.busy?' disabled':'')+'>Couper le rappel photo</button></section>';
 }
 function homeHTML(rem){
  const date=today(),done=S.list.find(x=>x.taken_on===date);
  let h='<section class="v2-card body-today"><h2 class="v2-card-title">Mon suivi du jour</h2><p class="v2-muted">Idéalement une fois par semaine, le matin à jeun, même lumière, même tenue.'+(done?' Déjà fait aujourd’hui : une nouvelle photo remplace celle de la même pose.':'')+'</p><div class="body-shots">';
  for(const [p,t] of POSES){
   const d=S.draft.photos[p];
   h+='<div class="body-slot">'+(d?'<img class="body-img" src="'+esc(d.url)+'" alt="'+t+', nouvelle photo"><button type="button" class="v2-link v2-link--muted" data-action="v2-body-clear" data-pose="'+p+'">Retirer</button>'
    :'<label class="body-pick"><input type="file" accept="image/*" data-body-photo="'+p+'" class="body-file"><span>'+t+'</span><small>'+(done?.[PATH[p]]?'Reprendre':'Ajouter')+'</small></label>')+'</div>';
  }
  h+='</div><label class="v2-field-label" for="body-weight">Poids à jeun (kg, facultatif)</label><input id="body-weight" class="v2-select" data-body-weight inputmode="decimal" autocomplete="off" placeholder="'+esc(done?.weight!=null?String(done.weight).replace('.',','):'Ex. 78,4')+'" value="'+esc(S.draft.weight)+'">'
   +'<button type="button" class="v2-btn" data-action="v2-body-save"'+(S.busy?' disabled':'')+'>'+(S.busy?'Envoi…':'Enregistrer')+'</button></section>';
  const series=weightSeries(S.list);
  if(series.length)h+='<section class="v2-card"><h2 class="v2-card-title">Poids</h2>'+chart(series)+'</section>';
  const list=sorted();
  if(list.filter(hasPhoto).length>=2)h+='<button type="button" class="v2-btn v2-btn--ghost" data-action="v2-body-compare">Comparer deux dates</button>';
  h+=reminderCard(rem);
  if(!list.length)return h+(S.error?'<p class="v2-card v2-empty">'+esc(S.error)+'</p>':'<p class="v2-card v2-empty">Ton premier suivi apparaîtra ici.</p>');
  h+='<section class="v2-card"><h2 class="v2-card-title">Historique</h2><ul class="body-list">';
  // 26 derniers suivis (environ 6 mois) : les miniatures ne sont téléchargées que pour ceux-là ; tous restent comparables.
  for(const x of list.slice(0,26))h+='<li><button type="button" class="body-row" data-action="v2-body-open" data-date="'+esc(x.taken_on)+'"><span class="body-row-date"><b>'+esc(dateLabel(x.taken_on,{year:true}))+'</b><small>'+esc(kg(x.weight))+'</small></span><span class="body-thumbs">'+POSES.map(([p,t])=>shot(x[PATH[p]],t+' du '+dateLabel(x.taken_on),'body-thumb')).join('')+'</span></button></li>';
  return h+'</ul>'+(list.length>26?'<p class="v2-muted">Les suivis plus anciens restent disponibles dans « Comparer deux dates ».</p>':'')+'</section>';
 }
 function detailHTML(){
  const x=S.list.find(r=>r.taken_on===S.detail);if(!x){S.view='home';return homeHTML()}
  return '<button type="button" class="v2-link v2-back" data-action="v2-body-back">Retour</button><section class="v2-card"><h2 class="v2-card-title">'+esc(dateLabel(x.taken_on,{year:true}))+' · '+esc(kg(x.weight))+'</h2><div class="body-big">'
   +POSES.map(([p,t])=>'<figure>'+shot(x[PATH[p]],t+' du '+dateLabel(x.taken_on))+'<figcaption>'+t+'</figcaption></figure>').join('')
   +'</div><button type="button" class="v2-link v2-link--muted" data-action="v2-body-delete" data-date="'+esc(x.taken_on)+'">Supprimer ce suivi</button></section>';
 }
 function compareHTML(){
  const list=sorted(),c=S.compare,A=list.find(x=>x.taken_on===c.a),B=list.find(x=>x.taken_on===c.b);
  const pick=(k,v)=>'<label class="v2-field-label" for="body-cmp-'+k+'">'+(k==='a'?'Avant':'Après')+'</label><select id="body-cmp-'+k+'" class="v2-select" data-body-compare="'+k+'">'+list.map(x=>'<option value="'+esc(x.taken_on)+'"'+(x.taken_on===v?' selected':'')+'>'+esc(dateLabel(x.taken_on,{year:true}))+(x.weight!=null?' · '+esc(kg(x.weight)):'')+'</option>').join('')+'</select>';
  let h='<button type="button" class="v2-link v2-back" data-action="v2-body-back">Retour</button><section class="v2-card"><h2 class="v2-card-title">Comparer</h2><div class="body-pickers"><div>'+pick('a',c.a)+'</div><div>'+pick('b',c.b)+'</div></div>'
   +'<div class="v2-seg body-poses" role="group" aria-label="Pose">'+[...POSES,['all','Les 3']].map(([p,t])=>'<button type="button" data-action="v2-body-pose" data-pose="'+p+'" aria-pressed="'+(c.pose===p)+'">'+t+'</button>').join('')+'</div>';
  if(!A||!B)return h+'<p class="v2-muted">Choisis deux dates.</p></section>';
  const poses=c.pose==='all'?POSES:POSES.filter(([p])=>p===c.pose);
  for(const [p,t] of poses)h+='<div class="body-side">'+[A,B].map(x=>'<figure>'+shot(x[PATH[p]],t+' du '+dateLabel(x.taken_on))+'<figcaption><b>'+esc(dateLabel(x.taken_on,{year:true}))+'</b> · '+esc(kg(x.weight))+(c.pose==='all'?' · '+t:'')+'</figcaption></figure>').join('')+'</div>';
  if(A.weight!=null&&B.weight!=null){const d=Math.round((B.weight-A.weight)*10)/10;h+='<p class="body-diff">Écart de poids : <b>'+(d>0?'+':d<0?'−':'')+esc(kg(Math.abs(d)))+'</b></p>'}
  return h+'</section>';
 }
 function html({reminders=null}={}){
  if(!userId||!api)return '<p class="v2-card v2-empty">Le suivi photo et poids est réservé aux comptes : connecte-toi pour le garder en sécurité.</p>';
  if(!S.loaded&&!S.loading)load();
  return S.view==='detail'?detailHTML():S.view==='compare'?compareHTML():homeHTML(reminders);
 }
 return {html,handle,change,setPhoto,setWeight,save,remove,load,state:()=>S};
}
return {create,POSES,parseWeight,weightSeries,localDay,dateLabel,browserResize};
});
