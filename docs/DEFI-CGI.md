# Défi CGI « All in sur l'expérience utilisateur » : Vrai ou bluff ?

Équipe Thiercelieux, Nuit de l'Info 2026. Guide pour le jury.

## En une phrase

Dans le musée des réussites de l'Humanité, le visiteur affronte un **Croupier IA** : il mise des jetons (sans valeur) pour deviner si une affirmation sur une œuvre est **vraie** ou si c'est un **bluff**. Il gagne ses jetons en **lisant les œuvres**. Le jeu lui apprend à repérer les fausses informations.

## Où est la fonctionnalité et comment l'utiliser

- Page : **`/cartes`** (lien « Vrai ou bluff » dans le menu).
- Les **fiches d'œuvres** s'ouvrent depuis la table (liste « Gagner des jetons », bouton 🎲, ou bouton « Découvrir l'œuvre » après chaque carte).

Déroulé :

1. Le visiteur reçoit 5 jetons. Chaque œuvre lue rapporte **+1 jeton** (une fois par œuvre).
2. « Tirer une carte » : le Croupier choisit une œuvre et écrit une affirmation.
3. Le Croupier annonce **ses chances estimées** et la **cote** (ex. 64 % → 1,6 : 1).
4. Le visiteur mise 1 à 3 jetons, puis répond « C'est vrai » ou « C'est un bluff ». Il peut acheter un **indice** (1 jeton).
5. La carte se retourne : gain ou perte, **explication** de la ruse, lien vers l'œuvre.
6. 5 bonnes réponses d'affilée : **JACKPOT** (+10 jetons).

Clavier : `T` tirer, `V` vrai, `B` bluff, `I` indice, `1` `2` `3` mise, `Échap` ferme une fiche.

## Mécanique casino retenue et sa valeur

| Mécanique | Détournement | Valeur pour le visiteur |
|---|---|---|
| **Bluff** (poker) | Le Croupier glisse de fausses affirmations parmi des vraies | Apprendre à douter et à vérifier, comme face à une fake news |
| **Jetons** | Gagnés en lisant les œuvres, jamais achetés | La lecture du musée devient la ressource du jeu |
| **Cote** (bookmaker) | Calculée à partir des chances réelles du visiteur | Comprendre intuitivement les probabilités : un pari risqué paie plus |
| **Mise** | Le visiteur engage plus quand il est sûr de lui | Il mesure sa propre confiance (calibration) |
| **Rareté des cartes** | Œuvres `rare` et `legendaire` : bonus de jetons | Pousse vers les œuvres majeures |
| **Jackpot** | Série de 5 bonnes réponses | Récompense la régularité plutôt que la chance |

Aucun argent réel : les jetons n'ont aucune valeur, rien ne s'achète, tout reste dans le navigateur.

## Comment l'IA intervient

Deux niveaux, pour que le jeu marche toujours.

### 1. Le Croupier IA (modèle de langage)

- **Modèle** : Claude (Anthropic), `claude-opus-5-5` par défaut, réglable avec `AI_MODEL`. Appel **depuis le serveur** (`app/api/cartes/route.ts` → `lib/casino/ia.ts`), avec le SDK officiel `@anthropic-ai/sdk` et une **sortie structurée** (schéma Zod).
- Le serveur décide seul si la carte sera vraie ou bluffée. L'IA :
  1. écrit une affirmation vraie, ou un bluff crédible, **uniquement à partir de la fiche de l'œuvre** ;
  2. l'adapte au **niveau** du visiteur (bluff grossier, plausible ou très fin) ;
  3. vise la **ruse qui piège le plus ce visiteur** (date décalée, chiffre modifié, mot absolu…) ;
  4. écrit l'explication et un indice.
- **Garde-fous** : une carte « vraie » n'est permise que sur une œuvre réelle avec source, ou sur une œuvre imaginée si elle dit clairement qu'elle l'est ; chaque chiffre d'une carte vraie doit exister dans la fiche (sinon la carte est rejetée) ; longueurs vérifiées ; quota par visiteur et global ; délai maximum. Toute carte écrite par l'IA porte l'étiquette « 🤖 Écrite par l'IA ».

### 2. Le cerveau du Croupier (algorithmes, sans réseau)

Dans `lib/casino/croupier.ts` :

- **Modèle du joueur de type Elo** : estime la probabilité que le visiteur réponde juste. Elle donne la **cote** affichée et fait évoluer son niveau (Valet → Dame → Roi).
- **Difficulté adaptative** : choisit le niveau de carte qui donne environ 65 % de chances (assez dur pour apprendre, assez facile pour rester motivé).
- **Choix de l'œuvre** : vise les salles où le visiteur se trompe le plus (lissage de Laplace), plus la nouveauté.
- **Générateur de bluffs** : si l'IA est coupée, il fabrique des cartes à partir des fiches (décale une date ou modifie un chiffre, plus finement au niveau expert ; présente une œuvre imaginée comme réelle). Environ une carte sur deux est vraie, pour toutes les œuvres.
- Cartes maison : 14 cartes écrites à la main dans `data/cartes.json`.

Le jeu se joue donc sans clé d'IA, sans réseau, et même si le serveur ne répond pas.

## Références casino supplémentaires (bonus)

1. **Page 404 en roulette** : toute adresse inconnue (ex. `/nimporte-quoi`) fait tourner une roulette qui tombe sur une œuvre au hasard (case verte comme le zéro).
2. **Bouton 🎲 « Œuvre au hasard »** : ouvre une œuvre pas encore lue.
3. **Avatars en figures de cartes** : le Croupier est le Valet de trèfle, puis la Dame de cœur, puis le Roi de pique selon le niveau.
4. **Sons de casino** (carte, jeton, victoire, jackpot) synthétisés, **coupés par défaut**.
5. **Jackpot** avec pluie de pièces après 5 bonnes réponses.
6. **Code Konami** (↑ ↑ ↓ ↓ ← → ← → B A) : **mode Las Vegas** aux néons.
7. **Jeton du logo** : 7 clics → « 7-7-7 », le jeton fétiche du Croupier.
8. **Message caché dans la console** du navigateur, avec un indice.
9. **Cartes rares et légendaires** avec un liseré doré.
10. **Ticket de grâce** : sans jeton et toutes les œuvres lues, la maison offre 3 jetons.
11. **Répliques du Croupier** (« Faites vos jeux ! », « Les jeux sont faits… »).

## Accessibilité et ergonomie

- Tout se joue au clavier, avec des raccourcis affichés sur les boutons.
- Annonces vocales (`aria-live`) pour le Croupier et les gains ; le focus va sur le résultat.
- Fiches en `<dialog>` natif (Échap pour fermer), textes alternatifs des images.
- Animations coupées si `prefers-reduced-motion`. Sons coupés par défaut.
- Couleur jamais seule porteuse de sens (« Gagné », « Perdu », « VRAI », « BLUFF » en toutes lettres).
- Mise en page adaptée au téléphone.

## Lancer le projet

Node 24 conseillé (testé aussi avec Node 23).

```
npm install
npm run dev
```

Puis ouvrir http://localhost:3000/cartes

Pour activer le Croupier IA, créer `.env.local` :

```
AI_API_KEY=une-cle-anthropic
# AI_MODEL=claude-opus-5-5   (facultatif)
```

Sans clé, le jeu fonctionne avec l'algorithme et les cartes du fichier.

## Fichiers du défi

| Fichier | Rôle |
|---|---|
| `app/cartes/page.tsx` | Page du jeu |
| `app/api/cartes/route.ts` | Distribution des cartes, quota, repli |
| `app/not-found.tsx` | Page 404 en roulette |
| `components/casino/` | Table de jeu, Croupier, fiche d'œuvre, bouton de lecture, roulette, styles |
| `lib/casino/croupier.ts` | Modèle du joueur, cotes, choix adaptatif, générateur de bluffs |
| `lib/casino/ia.ts` | Appel à Claude et vérification des cartes |
| `lib/casino/etat.ts` | Jetons et profil dans le navigateur |
| `lib/casino/son.ts` | Sons synthétisés |
| `data/cartes.json` | 14 cartes écrites à la main |

Pour l'équipe Musée : sur une future page d'œuvre, ajouter `<RecompenseLecture oeuvreId={oeuvre.id} />` (dans `components/casino/RecompenseLecture.tsx`) donne le jeton de lecture.
