# Greenskill : résultats

Défi Salvia. Skill : `.claude/skills/greenskill-analyser/`. Utilisation : `/greenskill-analyser` suivi du fichier ou dossier à analyser.

## 1. Test sur le code fait exprès

Code : `.claude/skills/greenskill-analyser/test/gaspilleur.mjs` (3 gaspillages volontaires).
Correction : `test/corrige.mjs`. Mesure : `node .claude/skills/greenskill-analyser/test/mesurer.mjs <fichier>`.

Conditions : MacBook (Apple Silicon), Node 24.23.0, 300 œuvres, 20 000 visites, réseau simulé à 5 ms par appel.
Le résultat est le même avant et après (empreinte `99785ae75651`).

| Problème | Règle | Correction | Avant | Après | Gain |
|---|---|---|---|---|---|
| Un appel réseau par œuvre, dans une boucle | 1 | Un seul appel groupé `?ids=…` | 300 appels, 1 703 ms | 1 appel, 9 ms | −299 appels (−99,7 %), −99,5 % de temps |
| `oeuvres.find` et `notes.find` dans `visites.map` | 3 | Deux `Map` construites une fois | 11,43 ms de calcul (médiane sur 20) | 2,45 ms | −79 % |
| `setInterval` jamais arrêté | 2 | `clearInterval` dans `fermer()` | 27 tours en 300 ms après fermeture | 0 | l'horloge s'arrête |

Note : le temps de calcul « avant » compte aussi les 300 appels (instantanés) à la fausse API ; il ne mesure pas seulement la recherche.

## 2. Sur le code du musée

À faire vers 2h, avec l'accord des auteurs. Mesure de départ (branche `main`, commit `9b555db`) :

| Mesure | Valeur |
|---|---|
| `npm run build` | réussi |
| Taille de `.next/static/chunks` | 1 208 Ko |

| Problème | Fichier:ligne | Correction | Avant | Après | Gain |
|---|---|---|---|---|---|
| | | | | | |
