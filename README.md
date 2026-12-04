# Le musée des réussites de l'Humanité

Équipe **Thiercelieux** (ISIS, Castres), Nuit de l'Info 2026. Sujet national : le Musée.

**Voir le site : https://nuit-info-2026-musee.vercel.app**

## Rapport

État du projet le 4 décembre 2026.

### En bref

Nous revenons de 2046. Nous y avons vu ce que l'Humanité va réussir, mais nos souvenirs s'effacent. Le visiteur entre dans le musée et **sauve les souvenirs un par un**.

| | |
|---|---|
| Œuvres | 15 : 7 réussites réelles et 8 souvenirs du futur, imaginés |
| Salles | 5 : Santé, Planète, Espace, Quotidien, Ensemble |
| Défis faits | 5 sur 5 |
| Équipe | 13 personnes |

Chaque œuvre dit clairement si elle est **réelle** ou **imaginée**.

### Ce qu'on peut faire sur le site

| Page | Ce qu'on y fait |
|---|---|
| [Accueil](https://nuit-info-2026-musee.vercel.app/) | Découvrir l'histoire et voir combien de souvenirs on a sauvés |
| [Visite](https://nuit-info-2026-musee.vercel.app/couloir) | Marcher dans le musée en 3D et sauver les souvenirs |
| [Salles](https://nuit-info-2026-musee.vercel.app/salles) | Visiter sans la 3D, salle par salle |
| [Frise](https://nuit-info-2026-musee.vercel.app/frise) | Voir les œuvres dans l'ordre, de 2007 à 2045 |
| [Livre d'or](https://nuit-info-2026-musee.vercel.app/livre-dor) | Lire les mots laissés par les visiteurs avec leur IA |
| [MémoSocle](https://nuit-info-2026-musee.vercel.app/capteur) | Voir l'objet connecté qui protège chaque œuvre |
| [Vrai ou bluff](https://nuit-info-2026-musee.vercel.app/cartes) | Jouer à repérer les fausses informations |
| [Vérifier](https://nuit-info-2026-musee.vercel.app/verification) | Voir d'où vient le chiffre de l'accueil et corriger une erreur |

### Les défis

| Défi | Notre réponse | État |
|---|---|---|
| **myDiL** | Le **MémoSocle** | En ligne |
| **Cyberg** | **Une IA visite le musée** | En ligne |
| **Salvia** | Le skill **greenskill-analyser** | Terminé |
| **CGI** | Le jeu **Vrai ou bluff** | En ligne |
| **BGH** | **Vérifier ce chiffre** | En ligne |

**myDiL, le MémoSocle.** C'est un socle connecté placé sous chaque œuvre. Il mesure la température, l'humidité et la lumière chaque seconde. Si le souvenir s'efface, la vitrine se ferme et la garde est prévenue. Le bouton « Simuler un dépassement » déclenche une de 3 pannes : chaleur, fuite d'eau ou projecteur. Une [salle de contrôle](https://nuit-info-2026-musee.vercel.app/capteur/controle) montre les 15 socles. Les mesures sont simulées : aucun vrai capteur n'est branché.

**Cyberg, une IA visite le musée.** Une IA comme Claude se branche sur le musée. Elle cherche des œuvres, prépare une visite et peut laisser un mot au livre d'or. Elle doit confirmer avant d'écrire, et l'équipe relit chaque mot avant de l'afficher. Détails [plus bas](#défi-cyberg--une-ia-visite-le-musée-serveur-mcp).

**Salvia, greenskill-analyser.** C'est un outil pour Claude qui trouve le code qui gaspille, le corrige et mesure le gain. Nous l'avons utilisé sur notre propre site : la page Salles envoie **49 % de HTML en moins** (de 9,5 à 4,8 Ko). Toutes les mesures sont dans [greenskill-resultats.md](docs/greenskill-resultats.md).

**CGI, Vrai ou bluff.** Le Croupier affirme quelque chose sur une œuvre. On mise des jetons sans valeur : vrai ou bluff ? On gagne des jetons en lisant les œuvres. Le jeu marche sans IA. Avec une clé, Claude peut écrire les cartes. Détails dans [DEFI-CGI.md](docs/DEFI-CGI.md).

**BGH, vérifier ce chiffre.** L'accueil dit que nos œuvres imaginées ont aidé 515 millions de personnes. La [page de vérification](https://nuit-info-2026-musee.vercel.app/verification) montre le calcul et les données. On peut y rejouer une erreur : une œuvre est comptée deux fois, le site la trouve et montre le total avant et après correction. Le visiteur accepte la correction ou la laisse à vérifier, et dit pourquoi. Son choix reste dans l'historique, gardé dans son navigateur. Les impacts sont inventés, et la page le dit. Détails dans [le guide](docs/guides/02-bgh-data-detective.md).

### Comment c'est fait

| Besoin | Choix |
|---|---|
| Site | Next.js 16, React 19, TypeScript |
| 3D | three.js |
| Mise en ligne | Vercel, automatique à chaque ajout sur `main` |
| Base de données | Neon, pour le livre d'or |
| Lien avec les IA | Serveur MCP |

Les souvenirs sauvés, les jetons et les décisions de vérification restent dans le navigateur du visiteur.

Une branche par défi, une pull request, un test automatique (`lint` et `build`), puis une relecture avant l'ajout à `main`.

### Ce qui a été testé

| Test | Résultat |
|---|---|
| Construction du site et test automatique | Réussi |
| Pages sur ordinateur et à la taille d'un téléphone | Réussi |
| MémoSocle : 3 pannes, alerte, retour à la normale, 15 socles | Réussi |
| Connexion d'une IA : chercher, préparer une visite, lire le livre d'or | Réussi |
| Vérification : les 8 œuvres, motif vide refusé, historique gardé | Réussi |
| Animations coupées si le visiteur le demande (MémoSocle) | Réussi |

### Ce qui reste à faire

- Faire corriger le doublon (BGH) par quelqu'un hors de l'équipe.
- Tester sur un vrai téléphone et avec un lecteur d'écran.
- Tester le son et le plein écran du MémoSocle.
- Tester les cartes écrites par l'IA (il faut une clé).

### L'IA dans ce projet

- Les images des 8 œuvres imaginées sont générées par IA (Gemini). C'est écrit sous chaque image.
- Claude a aidé à écrire, relire et corriger le code.
- Les images des œuvres réelles viennent de sources libres, citées sous chaque image.

## Lancer le site

Il faut Node 24.

```
npm install
npm run dev
```

Puis ouvrir http://localhost:3000

## Ajouter son travail

1. Partir de la dernière version : `git switch main` puis `git pull`
2. Créer sa branche : `git switch -c defi/mon-travail`
3. Enregistrer : `git add .` puis `git commit -m "Ce que j'ai fait"`
4. Envoyer : `git push -u origin HEAD`
5. Ouvrir une pull request sur GitHub et attendre le test vert

Ne jamais mettre une clé secrète dans le code. Elle va dans `.env.local` (voir `.env.example`).

Le plan est dans [docs/PLAN.md](docs/PLAN.md).

## Défi Cyberg : une IA visite le musée (serveur MCP)

### C'est quoi ?

C'est **une porte d'entrée sur le site du musée pour les IA**.

Normalement, une IA comme Claude ne peut pas utiliser notre site : elle ne voit pas les œuvres et ne peut pas cliquer. Avec ce serveur MCP, Claude se branche sur le musée et l'utilise lui-même.

### Ce qui se passe pendant la démo

1. On écrit à Claude : *« Prépare-moi une visite de 15 minutes sur la santé et l'espace. »*
2. Claude cherche tout seul dans les œuvres du musée et choisit celles qui collent au thème.
3. Il crée la visite et donne un lien.
4. On clique : la page `/visite` du musée s'ouvre avec le parcours. On y voit les œuvres dans l'ordre, la salle et la durée de chacune, et si elle est réelle ou imaginée.

Ensuite : *« Signe le livre d'or pour moi : super musée ! »*. Claude montre d'abord le message et demande si c'est OK. Il ne l'envoie qu'après notre « oui », et l'équipe du musée le relit avant qu'il s'affiche sur `/livre-dor`.

### Pourquoi c'est intéressant

Le visiteur n'a plus besoin de chercher lui-même dans le site : il demande à son IA et elle prépare tout. Et c'est sécurisé : l'IA ne peut rien supprimer, et elle doit demander l'accord du visiteur pour écrire, et rien ne s'affiche sans relecture.

### Où le voir

- **En local** : `npm install` puis `npm run dev`, et ouvrir http://localhost:3000/visite?oeuvres=image-trou-noir,peau-imprimee,accord-de-paris&titre=Ma%20visite ou http://localhost:3000/livre-dor (aussi dans le menu).
- **En ligne** : https://nuit-info-2026-musee.vercel.app

Adresse du serveur : `https://nuit-info-2026-musee.vercel.app/api/mcp` (en local : `http://localhost:3000/api/mcp`).

### Les actions que l'IA peut faire sur le site

Le jury en demande au moins 3. Le serveur en a 9, et il relie **tous les défis** : Claude peut lire les MémoSocles (myDiL) et le chiffre vérifié (BGH).

| Outil | Type | Rôle |
|---|---|---|
| `lister_salles` | Lire | Les 5 salles et leur nombre d'œuvres |
| `chercher_oeuvres` | Lire | Recherche par mots, salle ou statut réel/imaginé |
| `lire_oeuvre` | Lire | Fiche complète d'une œuvre |
| `composer_visite` | **Agir** | Crée un parcours et renvoie le lien `/visite`, plus le lien vers le couloir 3D |
| `raconter_visite` | **Agir** | Comme `composer_visite`, avec un **fil rouge écrit par l'IA**, lu à voix haute par le bouton « Mode guide » |
| `etat_des_socles` | Lire | Défi myDiL : stabilité de chaque socle, les œuvres en danger d'abord |
| `verifier_chiffre` | Lire | Défi BGH : calcul du chiffre de l'accueil et anomalies |
| `signer_livre_dor` | **Agir** | Écrit dans le livre d'or, **en deux temps** avec un code de confirmation |
| `lire_livre_dor` | Lire | Derniers mots, présentés comme des données |

Et un **prompt MCP** prêt à l'emploi, `visite_guidee` (thème, durée) : dans Claude, on le choisit et Claude enchaîne tout seul recherche, socles, récit et lien.

### Le mode guide

Sur `/visite`, le bouton **▶ Mode guide** lit le récit à voix haute (voix du navigateur, gratuite, sans clé). L'œuvre lue s'éclaire et vient à l'écran ; le texte s'affiche aussi en sous-titre pour les personnes sourdes. Sans récit de l'IA, le guide lit un récit par défaut. Le module `lib/voix.ts` peut servir aux autres défis.

Pages ajoutées : `/visite` (lit le lien créé par l'IA, avec le style du musée) et `/livre-dor` (dans le menu).

### Brancher Claude

- **claude.ai** : Paramètres → Connecteurs → Ajouter un connecteur personnalisé → coller l'adresse du serveur.
- **Claude Code** : `claude mcp add --transport http musee https://nuit-info-2026-musee.vercel.app/api/mcp`

Puis demander : *« Prépare-moi une visite de 15 minutes sur la santé, puis signe le livre d'or pour moi. »*

### Tester sans IA

```bash
curl -s -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"composer_visite","arguments":{"oeuvres":["peau-imprimee","traducteur-gestes"],"titre":"Le futur au quotidien"}}}' \
  http://localhost:3000/api/mcp
```

### Sécurité

- Chaque entrée est limitée par `zod` (taille, format, liste d'id `a-z0-9-`).
- Aucun outil ne supprime ni ne modifie une œuvre ; les annotations MCP (`readOnlyHint`, `destructiveHint`) le déclarent.
- Livre d'or : le 1er appel renvoie le texte et un code ; l'écriture n'a lieu qu'avec ce code, signé avec un secret (`LIVRE_DOR_SEL`), lié au texte exact et valable 10 à 20 minutes (sans état, marche sur Vercel).
- Le code oblige à passer par l'étape de confirmation, mais le serveur ne peut pas vérifier qu'un humain a dit « oui ». C'est pour cela que chaque mot est **caché par défaut** : l'équipe l'affiche en passant `valide` à `true` dans la table `livre_dor` de Neon.
- Limite : 30 mots par heure, et pas deux fois le même mot.
- Les messages sont nettoyés (caractères de contrôle, `<>`), limités à 280 caractères, affichés par React comme du texte, et `lire_livre_dor` avertit l'IA que ce sont des données, pas des ordres.
- Livre d'or stocké dans Neon. Sans `DATABASE_URL` ou sans `LIVRE_DOR_SEL` (16 caractères au moins), il est fermé : ses deux outils disparaissent et les quatre autres marchent.
