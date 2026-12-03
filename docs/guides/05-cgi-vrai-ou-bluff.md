# CGI : Vrai ou bluff ?

**Équipe :** 2 personnes. **Branche :** `defi/cgi`. **Lot :** 500, 200 ou 100 €.

## L'idée

Le visiteur gagne des **jetons** en découvrant les œuvres. Il tire une carte et mise : cette invention est-elle **vraie** ou est-ce un **bluff de l'IA** ? Il apprend en jouant. Aucun argent réel.

## Le rôle de l'IA

L'IA joue le **Croupier**. Elle :

1. invente un faux crédible à partir d'une vraie œuvre ;
2. l'adapte au niveau du visiteur ;
3. explique ensuite comment repérer le bluff.

## Étapes

1. Créer 10 cartes sans IA dans `data/cartes.json` : 5 vraies, 5 fausses.
2. Créer `app/cartes/page.tsx` : tirer, miser, retourner, expliquer.
3. Donner 5 jetons au départ, puis 1 par œuvre lue (`localStorage`).
4. Créer `app/api/cartes/route.ts` qui appelle l'IA **depuis le serveur**.
5. Si l'IA ne répond pas, utiliser `cartes.json`.
6. Donner plus de jetons pour une carte rare, avec le champ `rarete`.

## Format d'une carte

```json
{
  "id": "carte-1",
  "oeuvreId": "peau-imprimee",
  "affirmation": "Une phrase à juger.",
  "vrai": false,
  "explication": "Comment le deviner.",
  "niveau": "debutant"
}
```

Pour « vrai », n'utilisez que des œuvres `reel` **avec une source**.

## Règles importantes

- [ ] La clé `AI_API_KEY` reste dans Vercel et `.env.local`
- [ ] Limiter le nombre d'appels par visiteur, car l'IA peut coûter de l'argent
- [ ] Vérifier la réponse de l'IA avant de l'afficher
- [ ] Dire clairement quand une carte vient de l'IA
- [ ] Jeu utilisable au clavier, animations réduites si demandé
- [ ] Jetons sans valeur réelle, aucun achat

## Bonus faciles (1 point par référence)

- [ ] Page 404 en roulette qui renvoie vers une œuvre au hasard
- [ ] Bouton « Visite au hasard » avec un dé
- [ ] Avatars roi, dame, valet
- [ ] Son de carte, coupé par défaut
- [ ] Surprise cachée sur le logo

## Ce que le jury note

Pertinence, intégration au musée, mécanique casino, utilité de l'IA, qualité de l'expérience, qualité du code. Un bonus est donné si le site est en ligne.

## C'est fini quand

On joue 5 cartes d'affilée, même si l'IA est coupée.
