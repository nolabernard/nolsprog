// Rappel photo : le jour choisi, à l'heure locale, une fois, jamais si le suivi du jour est fait ; indépendant du rappel de séance.
const assert=require('assert');
(async()=>{
 const S=await import('../supabase/functions/send-reminders/schedule.js');
 const at=s=>Date.parse(s);
 // Lundi 7 décembre 2026, 7 h 35 à Paris = 6 h 35 UTC.
 const sub={enabled:false,photo_day:0,photo_hour:7,photo_minute:30,timezone:'Europe/Paris',photo_last_sent_on:null};
 assert.equal(S.isPhotoDue(sub,at('2026-12-07T06:35:00Z')),true,'rappel de séance coupé : le rappel photo part quand même');
 assert.equal(S.isPhotoDue(sub,at('2026-12-07T06:25:00Z')),false,'trop tôt');
 assert.equal(S.isPhotoDue(sub,at('2026-12-07T06:46:00Z')),false,'fenêtre dépassée');
 assert.equal(S.isPhotoDue(sub,at('2026-12-08T06:35:00Z')),false,'mardi');
 assert.equal(S.isPhotoDue({...sub,photo_day:null},at('2026-12-07T06:35:00Z')),false,'pas de rappel photo');
 assert.equal(S.isPhotoDue({...sub,photo_last_sent_on:'2026-12-07'},at('2026-12-07T06:35:00Z')),false,'déjà envoyé');
 assert.equal(S.isPhotoDue(sub,at('2026-12-07T06:35:00Z'),['2026-12-07']),false,'suivi déjà fait');
 assert.equal(S.isPhotoDue({...sub,photo_day:6,photo_hour:9,photo_minute:0},at('2026-12-13T08:05:00Z')),true,'dimanche 9 h');
 // Le rappel de séance ignore les réglages photo.
 assert.equal(S.isDue({...sub,hour:7,minute:30,days:[0]},at('2026-12-07T06:35:00Z')),false,'séance désactivée');
 console.log('rappel photo : ok');
})().catch(e=>{console.error(e);process.exit(1)});
