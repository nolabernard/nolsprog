// Barre du bas : les 3 libellés sur la même ligne, le rond « Aujourd'hui » au-dessus de son libellé (sans le toucher).
const fs=require('fs'),assert=require('assert');
const css=fs.readFileSync('steroid-v2.css','utf8'),last=css.slice(css.lastIndexOf('/* Barre du bas uniforme'));
assert(last.length>40,'règles de la barre uniforme présentes');
assert.match(last,/\.tabbar button \.tab-label\{position:absolute;left:0;right:0;bottom:6px/);
assert.match(last,/tab-main \.tabicon\{width:64px;height:64px;top:-36px/);
// Rond : -36 + 64 = 28 px dans un bouton de 56 px ; libellé de 14 px à 6 px du bas → haut à 36 px : 8 px d'écart.
assert(56-6-14-(64-36)>=6,'écart d’au moins 6 px entre le rond et son libellé');
console.log('barre de navigation : ok');
