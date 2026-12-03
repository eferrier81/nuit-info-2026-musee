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

Adresse du serveur : `https://nuit-info-2026-musee.vercel.app/api/mcp` (en local : `http://localhost:3000/api/mcp`).

### Les 6 outils

| Outil | Type | Rôle |
|---|---|---|
| `lister_salles` | Lire | Les 5 salles et leur nombre d'œuvres |
| `chercher_oeuvres` | Lire | Recherche par mot (sans accents), salle ou statut réel/imaginé |
| `lire_oeuvre` | Lire | Fiche complète d'une œuvre |
| `composer_visite` | **Agir** | Crée un parcours, calcule sa durée et renvoie le lien `/visite?oeuvres=…` |
| `signer_livre_dor` | **Agir** | Écrit dans le livre d'or, **en deux temps** avec un code de confirmation |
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
- Livre d'or : le 1er appel renvoie le texte et un code ; l'écriture n'a lieu qu'avec ce code, qui est lié au texte exact (sans état, marche sur Vercel).
- Les messages sont nettoyés (caractères de contrôle, `<>`), limités à 280 caractères, affichés par React comme du texte, et `lire_livre_dor` avertit l'IA que ce sont des données, pas des ordres.
- Livre d'or stocké dans Neon si `DATABASE_URL` est rempli, sinon en mémoire (perdu au redémarrage).
