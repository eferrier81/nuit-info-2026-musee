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
