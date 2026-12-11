// Barre du bas : une capsule en verre, trois entrées égales, pastille sous l'onglet actif (règles de fin de steroid-v2.css).
const fs=require('fs'),assert=require('assert');
const css=fs.readFileSync('steroid-v2.css','utf8');
const start=css.indexOf('/* Barre du bas en verre translucide, façon iOS');
assert(start>=0,'bloc de la barre en verre présent');
const block=css.slice(start);
assert.match(block,/\.shell:not\(\.immersive-shell\) \.tabbar\{[^}]*backdrop-filter:blur\(26px\)/,'verre flouté');
assert.match(block,/grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/,'trois entrées égales');
assert.match(block,/\.tabbar button\.active\{/,'état actif');
assert.match(block,/html\.theme-dark \.shell:not\(\.immersive-shell\) \.tabbar\{/,'version sombre');
assert(!/tab-main \.tabicon\{width:64px/.test(css),'plus de grand bouton central');
assert(!/\.tabbar::before\{[^}]*transform:translateX\(calc\(var\(--active-tab/.test(css),'plus de pastille glissante');
console.log('barre de navigation : ok');
