const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const appSource=fs.readFileSync('app.js','utf8');
const listeners={},store={},requests=[],user={id:'audit-test-user',email:'audit@example.invalid',user_metadata:{first_name:'Camille'}};
let signupMode='verify',networkDown=false,program=null,profile=null,sets=[],fetchCount=0;
const root={innerHTML:'',addEventListener:(type,fn)=>listeners[type]=fn,appendChild:()=>{},querySelector:()=>null,querySelectorAll:()=>[]};
const ctx={navigator:{onLine:true,vibrate:()=>{}},confirm:()=>true,SteroidDialog:{confirm:async()=>true,yesNo:async()=>true,ask:async()=>null,open:async()=>null,range:(a,b,s=1)=>{const o=[];for(let n=a;n<=b;n+=s)o.push(n);return o}},prompt:()=>null,document:{getElementById:id=>id==='app'?root:null,createElement:tag=>({tagName:tag,className:'',style:{},setAttribute:()=>{},remove:()=>{},textContent:''}),addEventListener:()=>{},visibilityState:'visible',scrollingElement:{scrollTop:0}},localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=v,removeItem:k=>delete store[k]},window:{addEventListener:()=>{},scrollTo:()=>{}},clearTimeout:()=>{},clearInterval:()=>{},setInterval:()=>0,crypto:require('node:crypto').webcrypto,Date,console,Math,Number,String,Array,JSON,Intl,Map,Set,setTimeout:()=>0,URL,URLSearchParams,location:{hash:'',pathname:'/nolsprog/',search:'',origin:'https://nolabernard.github.io'},history:{replaceState:()=>{}},Blob,structuredClone,globalThis:null,FormData:class{constructor(form){this.data=form.fields}get(key){return this.data[key]??null}}};
// Générateur v3 (tâche 3) : zones sensibles, matériel à domicile, exercices à éviter choisis dans le catalogue.
ctx.globalThis=ctx;ctx.fetch=async()=>({ok:true,status:200,text:async()=>'[]'});
vm.createContext(ctx);
for(const file of ['sport-rules.js','sport-guide.js','exercise-catalogue.js','program-engine.js','app.js'])vm.runInContext(fs.readFileSync(file,'utf8'),ctx,{filename:file});
const state=expr=>vm.runInContext(expr,ctx);
const click=async(action,fields={})=>{state('lastTap={a:"",t:0}');await listeners.click({target:{closest:()=>({dataset:{action,...fields}})}})};
const R=ctx.SteroidRules,E=ctx.NolsEngine;
(async()=>{
 // Validation : valeurs connues seulement, doublons retirés, anciennes réponses toujours valides.
 const base={...E.defaults};
 assert.equal(R.assess({...base,zones:['genou']}).valid,false);
 assert.equal(R.assess({...base,gear:['tapis']}).valid,false);
 assert.equal(R.assess({...base,avoidKeys:['exercice-inconnu']}).valid,false);
 const ok=R.assess({...base,zones:['genoux','genoux','dos'],gear:['banc'],avoidKeys:['hack-squat','hack-squat']});
 assert.equal(ok.valid,true);assert.deepEqual([...ok.profile.zones],['genoux','dos']);assert.deepEqual([...ok.profile.avoidKeys],['hack-squat']);
 assert.equal(R.assess({...base,avoid:'squat, dips',limitations:'yes'}).valid,true);
 assert.deepEqual([...E.defaults.zones],[]);assert.deepEqual([...E.defaults.gear],[]);assert.deepEqual([...E.defaults.avoidKeys],[]);
 // Étape « Tu t'entraînes où ? » : matériel à la maison seulement hors salle.
 state('A.view="onboard";A.step=2;A.answers={...NolsEngine.defaults,equipment:"gym"}');
 assert(!state('onboardUI()').includes('data-key="gear"'),'pas de matériel en salle');
 state('A.answers.equipment="none"');
 const home=state('onboardUI()');assert(home.includes('data-key="gear"')&&home.includes('Barre de traction'));
 await click('choice',{key:'gear',value:'elastiques'});await click('choice',{key:'gear',value:'banc'});await click('choice',{key:'gear',value:'banc'});
 assert.deepEqual([...state('A.answers.gear')],['elastiques']);
 // Étape « Derniers réglages » : zones et exercices à éviter, plus de question oui/non.
 state('A.step=4');
 const last=state('onboardUI()');
 assert(last.includes('data-key="zones"')&&last.includes('Bas du dos'),'zones');
 assert(last.includes('data-exsearch'),'recherche d’exercice');
 assert(!last.includes('data-key="limitations"'),'plus de question oui/non');
 await click('choice',{key:'zones',value:'genoux'});assert.deepEqual([...state('A.answers.zones')],['genoux']);
 await click('avoid-add',{key:'hack-squat'});await click('avoid-add',{key:'hack-squat'});
 assert.deepEqual([...state('A.answers.avoidKeys')],['hack-squat']);
 assert(state('onboardUI()').includes('Hack squat'),'puce affichée');
 await click('avoid-remove',{key:'hack-squat'});assert.deepEqual([...state('A.answers.avoidKeys')],[]);
 // Résultats de recherche : boutons d'ajout, sans les exercices déjà évités.
 state('A.answers.avoidKeys=["presse-a-cuisses"]');
 const res=state('avoidResultsHTML("presse")');assert(!res.includes('data-key="presse-a-cuisses"'));
 assert(state('avoidResultsHTML("curl")').includes('data-action="avoid-add"'));
 // Ancienne liste en texte : affichée, et effaçable.
 state('A.answers.avoid="squat, dips"');assert(state('onboardUI()').includes('squat, dips'));
 await click('avoid-text-clear');assert.equal(state('A.answers.avoid'),'');
 console.log('questionnaire v3 OK');
})().catch(e=>{console.error(e);process.exit(1)});
