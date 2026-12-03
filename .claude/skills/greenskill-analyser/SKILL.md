---
name: greenskill-analyser
description: Repère et corrige le code qui consomme trop de mémoire, de calcul ou de réseau. À utiliser quand on demande de réduire la consommation d'une portion de code, ou avec /greenskill-analyser.
---

# Greenskill : alléger le code

1. Lire le code demandé, puis `regles.md`.
2. Lister chaque gaspillage : fichier, ligne, cause, gravité.
3. Mesurer avant.
4. Corriger sans changer le résultat.
5. Mesurer après, puis lancer `npm run lint` et `npm run build`.
6. Donner un tableau : problème, correction, gain mesuré.

Ne jamais annoncer un gain qui n'a pas été mesuré.

## 1. Lire

- Lire seulement le code demandé (fichier, dossier ou fonction). Sans précision, demander quelle partie analyser.
- Lire `regles.md` en entier : il dit quoi chercher et comment le repérer.
- Regarder `exemples.md` si une règle n'est pas claire.
- Projet Next.js : lire le guide utile dans `node_modules/next/dist/docs/` avant de toucher au code Next (voir `AGENTS.md`).

## 2. Lister

Pour chaque gaspillage trouvé, une ligne :

| # | Fichier:ligne | Règle | Cause | Gravité |
|---|---|---|---|---|

Gravité :
- **forte** : se répète à chaque image, chaque requête ou chaque élément d'une liste qui grandit, ou ne s'arrête jamais.
- **moyenne** : se répète, mais sur une petite quantité fixe.
- **faible** : une seule fois, ou gain très petit.

Ne pas lister ce qui n'est pas un vrai gaspillage. Si le code est déjà bon, le dire.

## 3. Mesurer avant

Choisir la mesure qui va avec la règle (détails dans `regles.md`) :

| Quoi | Comment |
|---|---|
| Temps de calcul | Petit script Node avec `performance.now()`, au moins 100 tours, garder la médiane |
| Nombre d'appels réseau | Compter les appels à `fetch` (compteur autour de `fetch`, ou l'onglet Réseau) |
| Poids de la page | `npm run build`, `npx next start -p 3100`, puis `node .claude/skills/greenskill-analyser/outils/poids-pages.mjs http://localhost:3100 / /autre-page` (HTML et JS, brut et gzip). Sinon dans la console du navigateur : `performance.getEntriesByType("resource").reduce((t, r) => t + r.transferSize, 0)` |
| Poids du JavaScript | Après `npm run build`, taille de `.next/static/chunks` : `du -sk .next/static/chunks` |
| Minuteries / animations | Compter les appels sur 5 secondes, avant et après avoir quitté la page |

Noter le chiffre, l'outil et les conditions (machine, nombre de tours). Sans chiffre, pas de gain.

## 4. Corriger

- Une correction par gaspillage, la plus petite possible.
- Le résultat doit rester **identique** : même affichage, mêmes données, même ordre.
- Ne pas toucher aux fichiers d'une autre équipe sans l'accord de leurs auteurs. Proposer la correction, ne l'appliquer qu'après accord.
- Ne pas ajouter de bibliothèque.

## 5. Mesurer après

- Refaire exactement la même mesure qu'à l'étape 3.
- Mesure de page : arrêter l'ancien serveur et refaire `npm run build` avant de mesurer, sinon on mesure l'ancienne version.
- Si plusieurs corrections touchent la même mesure, mesurer aussi chacune seule pour savoir laquelle apporte le gain (une correction peut ne rien gagner seule).
- Vérifier que le résultat est le même (comparer les sorties, ou regarder la page).
- Lancer `npm run lint` puis `npm run build`. S'ils échouent, corriger ou annuler.

## 6. Rendre compte

| Problème | Correction | Avant | Après | Gain |
|---|---|---|---|---|

- Gain en chiffre et en pourcentage.
- Si une mesure n'a pas pu être faite, écrire « non mesuré » et ne pas donner de gain.
- Ajouter les résultats dans `docs/greenskill-resultats.md`.
