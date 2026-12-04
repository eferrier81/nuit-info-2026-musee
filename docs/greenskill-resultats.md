# Greenskill : résultats

Défi Salvia. Skill : `.claude/skills/greenskill-analyser/`. Utilisation : `/greenskill-analyser` suivi du fichier ou dossier à analyser.

## 1. Test sur le code fait exprès

Code : `.claude/skills/greenskill-analyser/test/gaspilleur.mjs` (3 gaspillages volontaires).
Correction : `test/corrige.mjs`. Mesure : `node .claude/skills/greenskill-analyser/test/mesurer.mjs <fichier>`.

**Critère du guide rempli :** lancé dans une nouvelle session, `/greenskill-analyser test/gaspilleur.mjs` a trouvé seul les 3 gaspillages (règles 1, 2 et 3, gravité forte).

Conditions : MacBook (Apple Silicon), Node 24.23.0, 300 œuvres, 20 000 visites, réseau simulé à 5 ms par appel.
`mesurer.mjs` lancé 3 fois par version (valeur du milieu). Temps de calcul : médiane sur 101 tours, après 10 tours de chauffe, API instantanée.
Le résultat est le même avant et après (empreinte `99785ae75651`).

| Problème | Règle | Correction | Avant | Après | Gain |
|---|---|---|---|---|---|
| Un appel réseau par œuvre, dans une boucle | 1 | Un seul appel groupé `?ids=…` | 300 appels, 1 693 ms | 1 appel, 9 ms | −299 appels (−99,7 %), −99,5 % de temps |
| `oeuvres.find` et `notes.find` dans `visites.map` | 3 | Deux `Map` construites une fois | 10,12 ms de calcul | 1,03 ms | −90 % |
| `setInterval` jamais arrêté | 2 | `clearInterval` dans `fermer()` | 27 tours en 300 ms après fermeture | 0 | l'horloge s'arrête |

Part de chaque correction dans le temps de calcul (chaque correction seule, 101 tours) :

| Version | Médiane | Gain |
|---|---|---|
| `gaspilleur.mjs` | 10,28 ms | — |
| Appel groupé seul (règle 1) | 10,01 ms | −3 % |
| `Map` seules (règle 3) | 1,05 ms | −90 % |
| `corrige.mjs` (les deux) | 1,00 ms | −90 % |

Le gain de calcul vient presque tout des `Map` ; l'appel groupé gagne sur le réseau (−299 appels), pas sur le calcul.
Effet vu pendant la mesure : après 111 ouvertures de `gaspilleur.mjs`, Node ne s'arrête plus seul, car les horloges tournent toujours (règle 2).

## 2. Sur le code du musée

Analyse de `app/`, `components/`, `lib/` avec `/greenskill-analyser` (point de départ : commit `9b555db`).
Le code est déjà soigné : images en WebP, `three` chargé seulement sur la visite, écouteurs et boucle 3D bien nettoyés.

### Gaspillages trouvés

| # | Fichier:ligne | Règle | Cause | Gravité |
|---|---|---|---|---|
| 1 | `components/Tableau.tsx:1` | 5 et 6 | Tout `Tableau` est client pour un seul attribut `data-sauve`. L'œuvre entière (description, mots-clés…) est recopiée dans le HTML pour chaque tableau, et `lib/salles` → `data/oeuvres.json` part dans le JavaScript du navigateur | moyenne |
| 2 | `components/Compteur.tsx:2` | 5 | Importe toutes les œuvres côté navigateur pour compter des id | moyenne |
| 3 | `lib/couloir3d.ts:249-255, 366-368` | 7 | 6 vecteurs neufs à chaque image de l'animation (360 par seconde), même au repos | faible |

Pas retenu : `.find` sur 5 salles ou 15 œuvres (calculé une fois au build, gain nul) ; images (déjà en WebP, 6 à 160 Ko, servies à la bonne taille par `next/image`).

### Corrections

Elles sont dans [`greenskill-mesures/corrections-musee.patch`](greenskill-mesures/corrections-musee.patch), **appliquées sur le site** avec l'accord de l'équipe Musée.

1. `Tableau` devient un composant serveur ; seul un petit `MarqueSauve` (nouveau, client) lit les souvenirs et pose `data-sauve`.
2. `Compteur` reçoit la liste des id (`app/page.tsx`) au lieu d'importer les œuvres ; recherche dans un `Set`.
3. `couloir3d.ts` : deux poses et deux vecteurs créés une fois puis réutilisés.

### Mesures

Conditions : MacBook Apple Silicon, Node 24.23.0, `npm run build` puis `next start`.
Poids : [`outils/poids-pages.mjs`](../.claude/skills/greenskill-analyser/outils/poids-pages.mjs) (HTML + `<script>` de la page, gzip niveau par défaut).
Fichiers bruts : [`avant-poids.txt`](greenskill-mesures/avant-poids.txt), [`tableau-seul.txt`](greenskill-mesures/tableau-seul.txt), [`apres-poids.txt`](greenskill-mesures/apres-poids.txt).
Vecteurs : [`couloir-vecteurs.mjs`](greenskill-mesures/couloir-vecteurs.mjs) (600 000 images, médiane de 3 lancements).

| Problème | Correction | Avant | Après | Gain |
|---|---|---|---|---|
| 1. Œuvres entières dans le HTML | `Tableau` serveur | `/salles` : 9,9 Ko gzip (47,9 brut) | 5,2 Ko gzip (37,6 brut) | −4,7 Ko, **−47 %** |
| 1. Données dans le JS (salles, fiches) | `Tableau` serveur | 186,5 Ko gzip (595,6 brut) | 181,0 Ko gzip (581,5 brut) | −5,5 Ko, −2,9 % |
| 2. Données dans le JS (accueil) | `Compteur` par id | 186,2 Ko gzip (595,0 brut) | 181,1 Ko gzip (581,8 brut) | −5,1 Ko, −2,7 % (le HTML prend +0,3 Ko brut) |
| 3. Vecteurs neufs à chaque image | Vecteurs réutilisés | 6 par image (360/s) ; 34 ms | 0 ; 27 ms | −100 % de vecteurs, −21 % de temps (très petit en valeur absolue) |

Résultat vérifié identique :
- HTML visible (sans les scripts) identique sur `/`, `/salles`, `/salles/sante`, `/oeuvres/vaccin-arn`.
- Dans le navigateur : « Sauver ce souvenir » passe `data-sauve` à `true`, l'accueil affiche « 1 sur 15 souvenirs sauvés ».
- Couloir 3D : s'affiche, avance au défilement, aucune erreur dans la console. Somme de contrôle des positions de caméra identique.
- `npm run lint` et `npm run build` réussis avec les corrections.

`/frise` et `/couloir` ne changent pas (ils n'utilisent ni `Tableau` ni `Compteur`).

### Contrôle sur le site complet

Refait avec les défis CGI et Cyberg ajoutés, sur un PC Windows, avec le même outil (gzip) :

| Mesure | Avant | Après | Gain |
|---|---|---|---|
| HTML de `/salles` | 9,5 Ko | 4,8 Ko | −49 % |
| JS de `/salles` | 193,6 Ko | 188,1 Ko | −2,8 % |
| JS de l'accueil | 193,9 Ko | 188,1 Ko | −3,0 % |
| HTML d'une visite de 3 œuvres (Cyberg) | 4,3 Ko | 3,3 Ko | −23 % |

## 3. Garder les gains dans le temps

- **Badge éco** (`components/BadgeEco.tsx`) en bas de chaque page : le poids réellement transféré, mesuré par le navigateur du visiteur, et le CO₂ estimé (modèle Sustainable Web Design v3 : 0,81 kWh/Go, 442 g CO₂/kWh). On voit tout de suite qu'une navigation dans le site ne coûte que quelques Ko : seul ce qui change est rechargé.
- **Budget carbone dans le test GitHub** (`scripts/budget-carbone.mjs`) : après le build, le test mesure 10 pages (HTML + JS + CSS en gzip). Si une page dépasse **230 Ko**, la pull request échoue et invite à passer `/greenskill-analyser` dessus. Mesure de départ : de 188 à 213 Ko par page, environ 0,07 g de CO₂.
