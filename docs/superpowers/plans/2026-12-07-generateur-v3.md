# Générateur de programme v3 — plan de réalisation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** un générateur qui utilise chaque réponse du questionnaire, explique ses choix et apprend du cycle précédent.

**Architecture :** nouveau module pur `program-builder.js` (`SteroidBuilder`) qui lit le catalogue enrichi ;
`NolsEngine.buildCycle` lui délègue. Aucune migration : nouvelles réponses dans `answers`, explications recalculées.

**Tech Stack :** JS navigateur sans build, modules UMD (global + `module.exports`), tests `node` (`scripts/*.test.cjs`).

**Spec :** `docs/superpowers/specs/2026-12-07-generateur-v3-design.md`

## Global Constraints
- Une PR par tâche, branche `type/sujet-20261207`, `./scripts/test-all.sh` vert avant chaque push, fusion sur accord.
- Déterministe : mêmes réponses → même cycle (aucun `Math.random`, aucune date dans le calcul).
- Clés du catalogue permanentes ; tout nouvel exercice a son entrée `BY_KEY` (`exercise-guide.js`).
- Zones : `epaules`, `genoux`, `dos`, `poignets`. Matériel à domicile : `banc`, `barre-traction`, `elastiques`.
- Anciennes réponses (`avoid` texte, `limitations` oui/non) toujours acceptées.
- `buildProgram` (v2) et l'empreinte de `engine-matrix` ne changent pas.
- Textes en français, ton direct ; jamais de diagnostic ni de mot médical dans les explications.

## Review Focus
1. Anciennes réponses (`avoid:'squat, dips'`, `limitations:'yes'`, pas de `zones`) : le cycle se construit, les exercices évités restent absents.
2. `gear` rempli mais `equipment:'gym'` : ignoré, aucun exercice élastique en salle.
3. Les 4 zones cochées à domicile sans matériel : un cycle quand même (pénalité, pas d'exclusion sans alternative), jamais d'erreur.
4. 6 séances de 30 min, débutant, sommeil court : durée respectée et au moins un exercice par séance.
5. Invité et démo (réponses par défaut) : `buildCycle(defaults)` fonctionne et donne `engineVersion:'v3.0'`.

---

### Task 1 : Catalogue enrichi
**Files :** Modify `exercise-catalogue.js`, `exercise-guide.js` (BY_KEY) ; Test : `scripts/catalogue-v3.test.cjs` ; Modify `scripts/catalogue-alternatives.test.cjs` si besoin.

**Interfaces — Produces :**
- Chaque entrée : `stress: string[]` (sous-ensemble des zones), `stability: 'machine'|'guide'|'libre'|'corps'`,
  facultatifs `needs: 'barre-traction'|'elastiques'` (requis à domicile), `homeWith: 'banc'` (exercice de salle possible à domicile avec haltères + ce matériel).
- `ZONES`, `GEAR` (tableaux gelés) ; `available(entry, {equipment='gym', gear=[]}) → boolean` :
  salle → `equipment` contient `gym` ou `any` ; domicile → (matériel compatible comme `equipmentOk` et `needs` absent ou dans `gear`)
  ou (`equipment==='dumbbells'` et `homeWith` dans `gear`).
- `alternatives(key, {…, gear=[]})` utilise `available`.
- Nouvelles clés (dessin) : `tractions` (assisted-pull-up, pullV, base, `['gym','none']`, needs barre-traction),
  `rowing-elastique` (row-cable, pullH, base), `tirage-vertical-elastique` (lat-pulldown, pullV, base),
  `elevations-laterales-elastique` (lateral-raise, side), `curl-elastique` (curl, biceps), `extension-triceps-elastique`
  (pushdown, triceps), `oiseau-elastique` (rear-delt, rear) — élastiques : `equipment:['none']`, `needs:'elastiques'`, finitions sauf rowing et tirage.
- `homeWith:'banc'` : `developpe-couche-halteres`, `developpe-incline-halteres`.
- Étiquettes : genoux = squats, fentes, presse, hack, leg extension ; dos = soulevés de terre, rowing buste penché et sac,
  squat guidé, développé épaules barre ; épaules = développés épaules, développé couché barre, dips, tirage prise large,
  élévation frontale ; poignets = développé couché barre, pompes, dips, curl barre EZ. Stabilité : machines (dont mollets,
  crunch machine, tractions assistées), `guide` (poulies, Smith, squat guidé, élastiques), `corps` (poids du corps, gainage, crunch, tractions, relevés), sinon `libre`.

- [ ] Test `catalogue-v3` : toutes les entrées ont `stress` ⊂ ZONES et une `stability` valide ; les 7 clés existent et ont un dessin `BY_KEY` ;
  `available(byKey('rowing-elastique'),{equipment:'none'})===false`, `…{gear:['elastiques']}===true`, `available(byKey('rowing-elastique'),{equipment:'gym'})===false` ;
  `available(byKey('developpe-couche-halteres'),{equipment:'dumbbells',gear:['banc']})===true`, sans banc `false` ;
  `byKey('hack-squat').stress` contient `genoux` ; `alternatives('rowing-avec-sac-a-dos',{equipment:'none'})` sans élastique.
- [ ] Le lancer : échec. Implémenter. Relancer `./scripts/test-all.sh` : vert. Commit, PR.

### Task 2 : Moteur v3 pur
**Files :** Create `program-builder.js` ; Test `scripts/generateur-v3.test.cjs`, `scripts/lib/builder-matrix.cjs`.

**Interfaces — Consumes :** Task 1 (`available`, étiquettes), `NolsEngine.estimatedMinutes`, `parseReps`, gabarits `plans` (exposer `NolsEngine.plans`).
**Produces (`SteroidBuilder`) :**
- `needs(answers) → {recovery:-2..1, level, bmi:number|null, lowImpact:boolean, minutes, days}` (règles du spec §3.1).
- `targets(needs, answers) → {Pectoraux:n, Dos:n, Jambes:n, Épaules:n, Bras:n, Abdominaux:n}` (spec §3.2 ; `answers.feedback?.volume===-1` → bas de plage).
- `chooseMethod(needs, answers) → {method, reason}` (spec §3.3).
- `buildCycle(answers) → {engineVersion:'v3.0', method, weeks:6, sessionsPerWeek, preferredDays, answers, sessions, cardio, reasons}`
  (même forme que le v2 pour `sessions` : `{position, code, title, focus, exercises:[{key,name,role,sets,repsMin,repsMax,rest}]}`).
- `explain(answers) → [{topic, text}]` = `buildCycle(answers).reasons`.
- Clés évitées : `avoidKeys` ∪ `resolveName` de chaque morceau de `avoid` ; morceaux non résolus → filtre par texte (≥ 3 lettres).

- [ ] Tests ciblés (valeurs du spec) : sommeil `under6` + travail `physical` → `recovery:-2` ; âge 66 → `-2` ;
  `goal:'fatloss'` → `cardio` 2 × 30 (2 × 20 si `recovery<=-1`) ; `fitness` 2 × 20 ; `restart` 1 × 20 ; `muscle` `[]` ;
  `zones:['genoux']` en salle → aucun exercice étiqueté genoux ; `avoidKeys:['hack-squat']` absent ;
  `avoid:'presse'` (ancien texte) → aucune presse ; débutant 3 jours → `fullbody` ; méthode imposée gardée ;
  `priority:['Bras']` → plus de séries Bras que sans ; même entrée deux fois → `JSON.stringify` identique ;
  chaque cycle a au moins une raison par séance de choix (méthode, volume, zones si cochées).
- [ ] Matrice (combinaisons du spec §6 + Review Focus 1-5) : invariants durée ≤ `duration`, aucune clé évitée,
  zone déclarée absente si une alternative existe, gainage `unit:'s'` gardé, au moins un exercice par séance.
- [ ] Implémenter, `test-all.sh` vert, commit, PR.

### Task 3 : Questionnaire
**Files :** Modify `program-engine.js` (`steps`, `defaults` : `zones:[]`, `gear:[]`, `avoidKeys:[]`), `sport-rules.js`, `app.js`
(rendu : type `multi` avec paires `[valeur, libellé]`, type `exercises` = recherche + puces, `gear` seulement si `equipment!=='gym'`),
`steroid-v2.css` ; Test `scripts/questionnaire-v3.test.cjs`.
- Libellés : zones « Épaules », « Genoux », « Bas du dos », « Poignets » ; matériel « Banc », « Barre de traction », « Élastiques ».
- L'étape « Derniers réglages » : `method`, `avoidKeys`, `zones` (la question `limitations` n'est plus affichée ; sa valeur reste lue).
- [ ] Tests : `SteroidRules` refuse une zone inconnue et une clé hors catalogue, retire les doublons ; anciennes réponses valides ;
  le rendu de l'étape « Tu t'entraînes où ? » avec `equipment:'gym'` n'affiche pas le matériel, avec `none` l'affiche.
- [ ] Implémenter, `test-all.sh`, commit, PR.

### Task 4 : Branchement dans l'app
**Files :** Modify `program-engine.js` (`buildCycle` → `SteroidBuilder.buildCycle`, ENGINE_VERSION v3), `index.html` (charger `program-builder.js`
après le catalogue et le moteur, `sw.js` liste de cache), `v2-cycle.js` (`fromEngine` : `cardio` → lignes `{id, cycle_id, type, minutes, per_week}`),
`app-v2.js` + `ui-v2.js` (Programme : « Pourquoi ce programme » ; accueil : carte de régénération pour `engine_version` ≠ `v3.0`,
« Voir mon nouveau programme » → flux `next`/`proposal` existant, « Plus tard » mémorisé dans `nolsprog-v2-ui:`; séance en semaine 1 :
note « Semaine de prise en main : garde 3 répétitions en réserve, on cale les charges. » et pas de conseil d'augmentation) ;
`app-v2.js` `alternatives` reçoit `gear` et `avoidKeys`. Test `scripts/branchement-v3.test.cjs`.
- [ ] Tests : `fromEngine` garde le cardio ; carte visible pour un cycle `v2.0`, absente pour `v3.0` et après « Plus tard » ;
  « Pourquoi ce programme » liste les raisons ; semaine 1 → note présente et aucun conseil d'augmentation ; démo et invité démarrent.
- [ ] Implémenter, `test-all.sh`, commit, PR.

### Task 5 : Bilan → cycle suivant
**Files :** Modify `v2-review.js` (`review` renvoie `feedback:{avoidSoft:[clés], stale:[clés], volume:0|-1}` ; `nextAnswers` le copie dans `answers.feedback`),
`program-builder.js` (pénalités −4 et −2), `ui-v2.js` (bilan : une ligne par changement prévu). Test : compléter `scripts/v2-review.test.cjs`.
- [ ] Tests : remplacé 2 fois → dans `avoidSoft` et absent du cycle suivant s'il a une alternative ; ≥ 40 % « Dur » → `volume:-1`
  et volume total plus bas ; aucune donnée → `feedback` vide et cycle identique à celui sans `feedback`.
- [ ] Implémenter, `test-all.sh`, commit, PR.
