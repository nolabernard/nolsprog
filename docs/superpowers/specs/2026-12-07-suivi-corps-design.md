# Suivi du corps (photos et poids) — conception et plan

Date : 07/12/2026. Validé dans la conversation (« Oui fait tout »).

## Intention
Suivre l'évolution physique : à tout moment (idéalement une fois par semaine, à jeun), 3 photos (face, côté, dos) et le poids.
Revoir les photos quand on veut, comparer deux dates au choix côte à côte, recevoir un rappel le jour choisi.

## Règles
- Comptes seulement (rien en invité, pas de fausses photos en démo). Réseau requis pour enregistrer (message clair hors ligne).
- Un suivi par date (`taken_on`, jour local) : refaire le même jour complète ou remplace (une pose non reprise garde sa photo).
- Poids facultatif, 30 à 300 kg, au dixième. Au moins une photo ou le poids pour enregistrer.
- Photos réduites à 1080 px (côté long), JPEG 0,82, ré-encodées (les métadonnées : lieu, appareil, disparaissent).
- Stockage privé Supabase `body-photos`, chemin `<user_id>/<date>/<pose>-<horodatage>.jpg` ; une photo remplacée est effacée.
- Affichage : téléchargement authentifié → `blob:` (CSP `img-src` + `blob:`), jamais d'URL publique.
- Compte supprimé : photos effacées (fonction `delete-account`), lignes effacées par cascade.
- Rappel photo par appareil (colonnes sur `push_subscriptions`) : jour + heure (défaut lundi 7 h 30), pas d'envoi si un suivi
  existe déjà ce jour-là ; indépendant des rappels de séance (désactiver l'un ne coupe pas l'autre).

## Données (migration `20261207180000_suivi_corps.sql`)
- `public.body_checkins(id, user_id → auth.users cascade, taken_on date, weight numeric(4,1), front_path, side_path, back_path,
  created_at, updated_at, unique(user_id, taken_on))`, RLS propriétaire, chemins obligatoirement sous `<user_id>/`.
- Bucket privé `body-photos` (2 Mo max, `image/jpeg`), règles `storage.objects` : dossier racine = `auth.uid()`.
- `push_subscriptions` + `photo_day` (null = pas de rappel photo), `photo_hour` (7), `photo_minute` (30), `photo_last_sent_on`.

## Écran (Progrès → onglet « Corps »)
- « Mon suivi du jour » : 3 cases photo (Face, Côté, Dos ; appareil photo ou galerie), poids, « Enregistrer ».
- Courbe du poids (un point par suivi).
- Historique par date (miniatures, poids) ; toucher ouvre le suivi en grand ; « Supprimer ce suivi » (confirmation).
- Comparer : date A, date B, pose (Face, Côté, Dos ou les 3) → côte à côte, date et poids sous chaque photo, écart de poids.
- Rappel photo : jour et heure, activer / désactiver (mêmes conditions que les rappels : iPhone = app sur l'écran d'accueil).

## Découpage (une PR chacun)
1. Serveur : migration, `send-reminders` (rappel photo, `isPhotoDue` testé), `delete-account` (photos). Appliqué et déployé sur accord.
2. App : module `body.js` (`SteroidBody`, logique testée sous Node, redimensionnement injecté), onglet Corps, comparaison,
   rappel photo dans `reminders.js`, CSP, cache effacé à la déconnexion. Politique de confidentialité (document du projet) mise à jour.
