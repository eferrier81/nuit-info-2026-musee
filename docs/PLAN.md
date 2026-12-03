# Plan : dépôt et mise en ligne

Équipe Thiercelieux (ISIS), Nuit de l'Info 2026. Sujet national : le Musée.

**État : approuvé.** Le code est dans le dossier `musee`.

## But

- Permettre à 13 personnes de travailler sans se gêner.
- Avoir un site en ligne dès le début, mis à jour après chaque ajout.
- Brancher 5 défis : myDiL, BGH, Cyberg, Salvia, CGI.

Le chef d'équipe s'occupe du Musée. Ce plan ne décide pas de son contenu.

## Technique

| Option | Avantage | Problème |
|---|---|---|
| **Next.js + Vercel** (choisi) | Site et serveur au même endroit, mise en ligne automatique | Base de données à part |
| GitHub Pages | Très facile | Pas de serveur pour cacher la clé d'IA ni pour le MCP |
| Serveur Node sur Render | Très libre | Souvent lent à démarrer en version gratuite |

- Code : TypeScript.
- Base de données : Neon (gratuite).
- Clés secrètes : dans Vercel et dans `.env.local`, jamais dans le code.

## Travail à plusieurs

1. Dépôt GitHub public sur le compte `eferrier81`.
2. `main` est protégée : on n'y écrit pas directement.
3. Une branche par tâche, par exemple `defi/mydil-alerte`.
4. Une demande d'ajout (pull request), relue par une autre personne.
5. Un test automatique doit réussir avant l'ajout.
6. Vercel met `main` en ligne.

## Qui fait quoi (à adapter)

| Partie | Personnes | Où dans le code |
|---|---|---|
| Musée (chef d'équipe) | 4 | `app/`, `data/oeuvres.json` |
| myDiL : objet connecté | 2 | `app/capteur/` |
| BGH : chiffre à vérifier | 2 | `app/verification/` |
| Cyberg : IA connectée + mise en ligne | 2 | `app/api/mcp/` |
| CGI : cartes avec IA | 2 | `app/cartes/` |
| Salvia : skill pour Claude | 1 | `.claude/skills/` |

À décider ensemble avant 19h45 : le format d'une œuvre. Exemple : `nom, année, salle, description, image`.

## Planning

| Heure | Étape |
|---|---|
| Avant 21h30 | Valider les 5 défis |
| 19h–19h45 | Dépôt prêt, page vide en ligne, format des œuvres choisi |
| 19h45–2h | Chacun code sa partie |
| 2h–5h | Tout assembler |
| 5h–6h30 | Tests : téléphone, clavier, lecteur d'écran |
| 6h30 | On n'ajoute plus rien, on corrige |
| 7h30 | Dépôt du rendu (limite : 8h01) |

## Ce que l'équipe doit fournir

- Comptes Vercel et Neon, clé d'IA pour CGI.
- Pseudos GitHub des membres.
- Réponse du Discord sur l'usage de l'IA pour coder.
