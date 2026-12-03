# Salvia : le skill qui allège le code

**Équipe :** 1 personne. **Branche :** `defi/salvia`. **Lot :** 600 € pour une seule équipe.

## L'idée

Un **skill** est un mode d'emploi que Claude suit. Le nôtre repère le code qui gaspille (mémoire, calcul, réseau), propose une correction et prouve le gain. On l'utilise sur le code du musée.

## Fichiers à créer

```
.claude/skills/greenskill-analyser/
  SKILL.md        le mode d'emploi
  regles.md       les gaspillages à chercher
  exemples.md     avant / après
docs/greenskill-resultats.md   les gains sur le musée
```

## Début de `SKILL.md`

```markdown
---
name: greenskill-analyser
description: Repère et corrige le code qui consomme trop de mémoire, de calcul ou de réseau. À utiliser quand on demande de réduire la consommation d'une portion de code, ou avec /greenskill-analyser.
---

1. Lire le code demandé, puis `regles.md`.
2. Lister chaque gaspillage : fichier, ligne, cause, gravité.
3. Mesurer avant.
4. Corriger sans changer le résultat.
5. Mesurer après, puis lancer `npm run lint` et `npm run build`.
6. Donner un tableau : problème, correction, gain mesuré.

Ne jamais annoncer un gain qui n'a pas été mesuré.
```

## Les règles à écrire

| Gaspillage | Correction |
|---|---|
| Appel réseau dans une boucle | Un seul appel groupé |
| `setInterval` jamais arrêté | Le nettoyer à la fermeture de la page |
| Recherche dans une liste, dans une boucle | Une `Map` |
| Image trop lourde | WebP, bonne taille, chargement différé |
| Trop de code envoyé au navigateur | Garder `"use client"` pour l'interactif |
| `SELECT *` en base de données | Seulement les colonnes utiles |
| Même calcul refait sans arrêt | Garder le résultat |
| Grosse bibliothèque pour peu de choses | Une fonction simple |

## Étapes

1. Écrire `SKILL.md` et 8 règles.
2. Tester sur un petit code fait exprès avec 3 gaspillages.
3. Vers 2h, l'utiliser sur le vrai code de l'équipe.
4. Corriger avec l'accord des auteurs.
5. Noter les gains : poids de page, nombre d'appels, temps.

## C'est fini quand

`/greenskill-analyser` trouve les 3 gaspillages du test, et on a au moins **3 corrections mesurées** sur le musée.
