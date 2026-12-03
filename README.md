# Le musée des réussites de l'Humanité

Équipe Thiercelieux, Nuit de l'Info 2026.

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
- **En ligne avant la fusion** : le lien d'aperçu que le bot Vercel met en commentaire de la pull request.
- **En ligne après la fusion** : https://nuit-info-2026-musee.vercel.app

Adresse du serveur : `https://nuit-info-2026-musee.vercel.app/api/mcp` (en local : `http://localhost:3000/api/mcp`).

### Les 6 actions que l'IA peut faire sur le site

Le jury en demande au moins 3.

| Outil | Type | Rôle |
|---|---|---|
| `lister_salles` | Lire | Les 5 salles et leur nombre d'œuvres |
| `chercher_oeuvres` | Lire | Recherche par un ou plusieurs mots (sans accents, singulier ou pluriel), salle ou statut réel/imaginé |
| `lire_oeuvre` | Lire | Fiche complète d'une œuvre |
| `composer_visite` | **Agir** | Crée un parcours, calcule sa durée et renvoie le lien `/visite?oeuvres=…` |
| `signer_livre_dor` | **Agir** | Envoie un mot au livre d'or, **en deux temps** avec un code de confirmation |
| `lire_livre_dor` | Lire | Derniers mots, présentés comme des données |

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
