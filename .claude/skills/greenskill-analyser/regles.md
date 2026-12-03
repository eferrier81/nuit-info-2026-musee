# Les gaspillages à chercher

Pour chaque règle : comment la repérer, comment corriger, comment mesurer.
Les recherches `grep` donnent des pistes, pas des preuves : toujours lire le code autour.

## 1. Appel réseau dans une boucle

- **Repérer** : `fetch`, `axios`, une requête en base ou un appel d'API à l'intérieur de `for`, `forEach`, `map`, `while`. Aussi : `await` dans une boucle.
  `grep -nE "for \(|forEach|\.map\(" -A5 | grep -E "fetch|await|query"`
- **Corriger** : un seul appel groupé (une route qui prend une liste d'id, `WHERE id IN (...)`). Sinon, au moins lancer les appels ensemble avec `Promise.all`.
- **Mesurer** : nombre d'appels et temps total.
- **Gravité** : forte si la liste peut grandir.

## 2. `setInterval` jamais arrêté

- **Repérer** : `setInterval`, `setTimeout` qui se relance, `requestAnimationFrame` en boucle, `addEventListener` sans `clearInterval` / `cancelAnimationFrame` / `removeEventListener` à la fermeture.
  En React : dans un `useEffect` qui ne renvoie pas de fonction de nettoyage.
- **Corriger** : garder l'identifiant et nettoyer à la fermeture (`return () => clearInterval(id)` dans `useEffect`, ou un `AbortController` pour les écouteurs).
- **Mesurer** : nombre d'appels du minuteur 5 secondes après avoir quitté la page (doit tomber à 0).
- **Gravité** : forte (tourne pour toujours, et s'ajoute à chaque visite de la page).

## 3. Recherche dans une liste, dans une boucle

- **Repérer** : `.find`, `.includes`, `.indexOf`, `.filter`, `.some` sur un tableau, à l'intérieur d'une boucle ou d'un autre `.filter` / `.map`.
  `grep -nE "\.(filter|map|forEach)\(.*\.(includes|find|indexOf|some)\("`
- **Corriger** : construire une fois une `Map` (clé → objet) ou un `Set` (pour `includes`), puis chercher dedans.
- **Mesurer** : temps sur une grande liste (par exemple 10 000 éléments), avant / après.
- **Gravité** : forte si les deux listes peuvent grandir (coût n × m), faible si elles ont 10 éléments fixes.

## 4. Image trop lourde

- **Repérer** : `.png`, `.jpg`, `.jpeg`, `.gif` dans `public/` ; balise `<img>` au lieu de `next/image` ; image affichée plus petite que sa taille réelle ; pas de `loading="lazy"` sous la ligne de flottaison ; `sizes` absent avec `fill`.
  `find public -type f \( -name "*.png" -o -name "*.jpg" -o -name "*.jpeg" \) -size +100k`
- **Corriger** : WebP (ou AVIF), dimensions proches de l'affichage, chargement différé, `sizes` juste.
- **Mesurer** : poids des images transférées sur la page (onglet Réseau, filtre Img).
- **Gravité** : forte au-dessus de 200 Ko par image.

## 5. Trop de code envoyé au navigateur

- **Repérer** : `"use client"` en haut d'un composant qui n'a ni état (`useState`, `useEffect`…), ni événement (`onClick`…), ni API du navigateur. Une page entière en `"use client"` alors qu'un seul bouton est interactif. Gros import (ex. `three`) chargé au démarrage au lieu de `import()`.
  `grep -rln '"use client"' app components lib`
- **Corriger** : enlever `"use client"` quand c'est inutile ; descendre la partie interactive dans un petit composant client ; charger les gros modules avec `import()` au moment où on en a besoin.
- **Mesurer** : taille de `.next/static/chunks` après `npm run build`, et JavaScript transféré sur la page.
- **Gravité** : moyenne à forte selon la taille du code concerné.

## 6. `SELECT *` en base de données

- **Repérer** : `SELECT *`, ou un ORM sans liste de colonnes (`findMany()` sans `select`), alors qu'on n'utilise que quelques champs. Aussi : pas de `LIMIT` sur une liste affichée.
  `grep -rniE "select \*|findMany\(\)"`
- **Corriger** : lister seulement les colonnes utiles ; ajouter `LIMIT`.
- **Mesurer** : taille de la réponse (octets) et temps de la requête.
- **Gravité** : forte si une colonne est grosse (texte long, image, JSON).

## 7. Même calcul refait sans arrêt

- **Repérer** : le même appel avec les mêmes arguments plusieurs fois (ex. `liste.find(...)` deux fois dans la même page) ; un calcul lourd dans le corps d'un composant React sans `useMemo` ; un calcul qui ne dépend pas de la boucle mais est fait à chaque tour ; un objet recréé à chaque image d'une animation.
- **Corriger** : garder le résultat (variable, `useMemo`, cache simple dans une `Map`, sortir le calcul de la boucle).
- **Mesurer** : nombre d'appels de la fonction et temps total.
- **Gravité** : forte dans une boucle d'animation (60 fois par seconde), faible pour un appel en double.

## 8. Grosse bibliothèque pour peu de choses

- **Repérer** : dans `package.json`, une dépendance utilisée une ou deux fois pour une chose simple (`lodash` pour un `debounce`, `moment` pour formater une date, `axios` pour un `fetch`). Import de toute la bibliothèque (`import _ from "lodash"`).
  `grep -rn "from \"<nom>\"" app components lib | wc -l`
- **Corriger** : une fonction simple, ou l'API native (`Intl.DateTimeFormat`, `fetch`, `structuredClone`…). Sinon importer seulement la fonction utile.
- **Mesurer** : taille de `.next/static/chunks` après `npm run build`.
- **Gravité** : selon le poids de la bibliothèque.

## Règles en plus

### 9. Animation qui tourne pour rien

- **Repérer** : `requestAnimationFrame` qui redessine à chaque image même quand rien ne bouge, ou quand l'élément n'est pas visible.
- **Corriger** : ne dessiner que si quelque chose a changé ; arrêter la boucle quand l'élément sort de l'écran (`IntersectionObserver`) ou que la page est cachée (`visibilitychange`).
- **Mesurer** : nombre de rendus sur 5 secondes au repos.

### 10. Écriture trop fréquente

- **Repérer** : `localStorage.setItem`, requête d'enregistrement ou `setState` à chaque frappe ou à chaque `scroll`.
- **Corriger** : regrouper (attendre une pause de 300 ms), ou écouter l'événement en mode `passive`.
- **Mesurer** : nombre d'écritures pour la même action.
