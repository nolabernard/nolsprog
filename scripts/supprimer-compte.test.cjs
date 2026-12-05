// Suppression du compte (exigée par les stores) : bouton dans les Réglages, double confirmation, fonction serveur protégée.
const fs=require('fs'),assert=require('assert');
const app=fs.readFileSync('app.js','utf8'),fn=fs.readFileSync('supabase/functions/delete-account/index.ts','utf8'),sql=fs.readFileSync('supabase/migrations/20261204234500_delete_user_backup.sql','utf8');
assert.match(app,/data-action="delete-account">Supprimer mon compte</,'bouton dans les Réglages');
assert.match(app,/a==='delete-account'\)\{await deleteAccount\(\)/,'action reliée');
assert.match(app,/D\.confirm\([^)]*définitivement/,'première confirmation');
assert.match(app,/!=='SUPPRIMER'\)/,'mot à saisir');
assert.match(app,/catch\(e\)\{A\.busy=false;setNotice\('Le compte n’a pas été supprimé/,'échec : rien n’est effacé sur l’appareil');
assert.match(fn,/db\.auth\.getUser\(token\)/,'jeton utilisateur vérifié');
assert.match(fn,/body\.confirm !== "SUPPRIMER"/,'confirmation exigée côté serveur');
assert.match(fn,/auth\.admin\.deleteUser\(uid\)/,'supprime uniquement le compte appelant');
assert.doesNotMatch(fn,/service_role["']?\s*[:=]\s*["']ey/,'aucune clé dans le code');
assert.match(sql,/revoke all on function public\.delete_user_backup\(uuid\) from public, anon, authenticated/,'fonction de sauvegarde fermée aux comptes');
console.log('suppression du compte : ok');
