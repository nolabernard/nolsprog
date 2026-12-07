# Générateur de programme v3 — conception

Date : 07/12/2026. Validé dans la conversation : questionnaire « A » (démarrage rapide, quelques réponses en plus,
le reste affinable plus tard), moteur v3 à côté de l'actuel, régénération proposée et jamais imposée.

## Intention
Les programmes générés ne tiennent pas compte de tout ce que la personne répond et ne sont pas assez personnalisés.
Le nouveau générateur doit utiliser chaque réponse pour une raison précise, et pouvoir dire laquelle.

## Objectifs
- Chaque réponse du questionnaire change quelque chose de vérifiable dans le programme (sauf le sexe, voir plus bas).
- Trois nouvelles réponses : zones sensibles, matériel précis à domicile, exercices à éviter choisis dans le catalogue.
- Répartition choisie par score, volume calculé pour tous les groupes musculaires, exercices choisis par score.
- Cardio proposé selon l'objectif.
- Le bilan de fin de cycle modifie le cycle suivant à partir des vraies séances.
- « Pourquoi ce programme » : chaque choix important a sa raison, en français simple.

## Non-objectifs
- Pas de changement de base de données (tout tient dans `user_profiles.answers` et `cycles.answers_snapshot`).
- Pas d'IA générative : le moteur reste déterministe (mêmes réponses → même programme).
- Pas de charges conseillées au départ, ni de questions « exercices aimés » ou « sport à côté » (questionnaire B, plus tard).
- Le suivi photo hebdomadaire est un projet séparé, traité après celui-ci.

## Anti-objectifs (échec même si « ça marche »)
- Un cycle en cours modifié sans action de la personne.
- Un exercice qu'elle a demandé d'éviter qui réapparaît.
- Un discours médical : une zone sensible écarte ou limite des exercices, elle ne donne jamais de diagnostic ni de soin.
- Une séance qui dépasse la durée choisie.
- Un questionnaire nettement plus long : au plus 3 réponses en plus, toutes facultatives.

## Contraintes
- Site statique, sans build ; modules purs testés sous Node (`module.exports` + global navigateur).
- Clés du catalogue permanentes ; tout nouvel exercice a son entrée `BY_KEY` dans `exercise-guide.js` (dessin existant réutilisé).
- Anciennes réponses toujours valides : `avoid` (texte) et `limitations` (`yes`/`no`) restent lus.
- Règles du CLAUDE.md inchangées (gainage en secondes, charge manquante ≠ 0, comptage des séances, etc.).

## Approches étudiées
1. **Moteur v3 à côté de l'actuel (retenue).** Nouveau module pur ; `NolsEngine.buildCycle` lui délègue.
   `buildProgram` (v2) reste pour les tests d'empreinte existants et l'aperçu tant qu'il en a besoin.
   Les cycles existants gardent leur `engine_version`. Plus de travail au départ, mais une structure faite pour la personnalisation.
2. Retoucher le moteur actuel couche par couche : plus rapide au début, mais les gabarits fixes limitent vite.
3. Faire générer le programme par une IA : non reproductible, non testable, contraire au CLAUDE.md.

## Conception

### 1. Questionnaire (étape « Derniers réglages » et étape « Tu t'entraînes où ? »)
| Clé | Type | Valeurs | Défaut | Affichage |
|---|---|---|---|---|
| `zones` | multi | `epaules`, `genoux`, `dos` (bas du dos), `poignets` | `[]` | remplace la question oui/non « Douleur ou limitation » |
| `gear` | multi | `banc`, `barre-traction`, `elastiques` | `[]` | seulement si `equipment` ≠ `gym` (à domicile) |
| `avoidKeys` | liste de clés | clés du catalogue | `[]` | recherche dans le catalogue (`SteroidCatalogue.search`), puces retirables |

Compatibilité : `limitations:'yes'` sans `zones` garde l'avertissement actuel ; `avoid` (texte) est découpé et chaque
morceau passe par `resolveName` → clé ajoutée aux clés évitées ; un morceau non reconnu garde l'ancien filtre par texte.
`sport-rules.js` valide les nouvelles clés (valeurs connues seulement, doublons retirés).

### 2. Catalogue enrichi (`exercise-catalogue.js`)
Chaque entrée reçoit :
- `stress` : zones sollicitées fortement (`epaules`, `genoux`, `dos`, `poignets`), ex. développé couché barre → épaules,
  poignets ; squat guidé → genoux, dos ; soulevé de terre roumain → dos ; dips → épaules, poignets.
- `stability` : `machine`, `guide` (poulie, barre guidée), `libre`, `corps` (poids du corps).
- `gear` (facultatif) : matériel à domicile requis (`banc`, `barre-traction`, `elastiques`).
Nouveaux exercices à domicile (clés nouvelles, dessins existants) : tractions (barre de traction), rowing élastique,
tirage vertical élastique, élévations latérales élastique, curl élastique, extension triceps élastique,
oiseau élastique. Le développé couché et le développé incliné haltères deviennent possibles à domicile avec un banc.
La liste interne du moteur v2 n'est pas utilisée par le v3 : une seule source, le catalogue.

### 3. Moteur v3 (`program-builder.js`, `SteroidBuilder`)
Étapes pures, chacune testée seule :

1. **Profil → besoins** (`needs(answers)`).
   - Récupération R de −2 à +1 : sommeil (< 6 h −1, > 8 h +1 plafonné), travail physique −1, activité élevée −1,
     âge ≥ 50 −1, âge ≥ 65 −1 de plus. Plancher −2.
   - Niveau réel : `level`, abaissé d'un cran si `currentSessions` = 0 (sauf débutant).
   - Budget : `daysCount` × `duration`.
   - Corpulence (IMC ≥ 30 calculé avec taille et poids, si fournis) : préférence pour les exercices sans impact et le
     vélo ou la marche en cardio. Jamais affichée ni nommée ; la raison montrée est « mouvements doux pour les articulations ».
   - Sexe : non utilisé (choix assumé : les recommandations de volume ne le justifient pas ici).
2. **Cibles de volume** (`targets(needs)`), séries par muscle et par semaine pour Pectoraux, Dos, Jambes, Épaules, Bras,
   Abdominaux : plage du niveau (`VOLUME`), bas de plage si R ≤ −1, milieu sinon ; priorité +30 % (plafond = haut de plage) ;
   Bras et Abdominaux : minimum d'entretien (moitié du bas de plage) sauf priorité.
3. **Répartition par score** (`chooseMethod`). Si la personne a choisi une méthode, elle est gardée. Sinon chaque méthode de
   `methodsFor(n)` reçoit : +3 si chaque grand groupe est travaillé au moins 2 fois par semaine ; −2 par séance dont le
   volume ne tient pas dans la durée ; −3 pour un split chez un débutant ; −2 pour 6 séances PPL si R ≤ −1 ;
   égalité départagée par l'ordre actuel (full body, haut/bas, hybride, PPL). Gabarits de mouvements : ceux du v2.
4. **Répartition du volume** : les séries de chaque muscle sont réparties entre les séances qui le travaillent,
   exercice de base d'abord (4 séries max par exercice, 2 min), puis un exercice de finition si besoin.
5. **Choix des exercices par score** (`pick(pattern, contexte)`) parmi les entrées compatibles (matériel + `gear`) :
   exclu si clé évitée ou texte évité ; exclu si `stress` touche une zone déclarée et qu'une autre option existe,
   sinon −5 ; débutant : `machine`/`guide` +2, `libre` avec barre −2 ; R ≤ −1 : `machine` +1 ; IMC ≥ 30 : fentes −2 ;
   pénalités du bilan (`feedback`, voir 7) ; variété : −3 si déjà dans la semaine ; égalité départagée par le hachage
   stable actuel (reproductible).
6. **Ajustement au temps** : estimation actuelle (`estimatedMinutes`). Tant que la séance dépasse : −1 série aux
   finitions (min 2), puis repos des finitions à 60 s, puis retrait de la dernière finition. Jamais d'exercice de base retiré.
7. **Bilan → cycle suivant** (`v2-review.js`, `nextAnswers`) : ajoute à la réponse un `feedback` déterministe :
   exercices remplacés ≥ 2 fois → évités doucement (−4) ; exercices sans progrès sur ≥ 3 séances → −2 (une variante
   passe devant) ; ≥ 40 % de séries « Dur » → `volume:-1` (bas de plage) ; régularité : règle actuelle.
   Le `feedback` est visible dans le bilan (« on change X, car… ») et modifiable avant validation, comme aujourd'hui.
8. **Cardio** (`cardio(needs)`) → `built.cardio = [{type, minutes, per_week}]`, repris par `fromEngine` dans `cycle.cardio` :
   perte de gras 2 × 30 min (R ≤ −1 : 2 × 20), forme 2 × 20, reprise 1 × 20, autres objectifs rien.
   Type : vélo en salle, marche à domicile (vélo aussi si IMC ≥ 30 en salle).
9. **Explications** (`explain(answers)`) : liste `[{topic, text}]` recalculée depuis `answers_snapshot`, rien en base.
   Ex. « 3 séances en full body : tu as 3 jours et 45 min », « Pas de squat guidé : tu as coché les genoux »,
   « Une série de moins par exercice : sommeil court ».

### 4. Progression du cycle
Déjà en place : progression double (conseils en séance) et semaine 6 allégée. Ajout : semaine 1 « prise en main »,
une note en séance « garde 3 répétitions en réserve, on cale les charges » et pas de conseil d'augmentation cette semaine-là.

### 5. Branchement dans l'app
- `NolsEngine.buildCycle` → v3 (`engineVersion:'v3.0'`), y compris invité, démo et cycle suivant.
- Programme : « Pourquoi ce programme » (explications) pour un cycle v3.
- Cycle d'une ancienne version : carte « Nouveau générateur disponible » → « Voir mon nouveau programme » ouvre le flux
  existant du cycle suivant (proposition, puis validation ; l'ancien cycle est archivé). « Plus tard » masque la carte.
- Récapitulatif du questionnaire (`recapUI`) : aperçu par le v3.

### 6. Tests
- Matrice des combinaisons (comme `engine-matrix`) étendue aux zones, au matériel et à la récupération ; invariants :
  aucune clé évitée, aucune zone déclarée sollicitée quand une alternative existe, durée respectée, volume minimum
  atteint quand le temps le permet, gainage en secondes, déterminisme, chaque cycle a ses explications.
- Tests de chaque étape pure, du questionnaire (validation, compatibilité des anciennes réponses), du bilan (`feedback`).

## Découpage en PR
1. Catalogue : étiquettes `stress`, `stability`, `gear` + exercices à domicile et leurs dessins.
2. Moteur v3 pur + matrice de tests (pas encore branché).
3. Questionnaire : zones, matériel, exercices à éviter + validation et compatibilité.
4. Branchement : `buildCycle` v3, cardio, « Pourquoi ce programme », carte de régénération, semaine de prise en main.
5. Bilan → `feedback` du cycle suivant.

## Laissé au constructeur
Valeurs exactes des étiquettes par exercice (à justifier par mouvement dans un commentaire), textes d'explication,
mise en page de la carte de régénération (styles dans `steroid-v2.css`).
