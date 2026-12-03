# Le format d'une œuvre

À lire par toute l'équipe. Presque tous les défis utilisent ces informations.

## Trois formats possibles

| Format | Ce qu'on garde | Avis |
|---|---|---|
| **Simple** | nom, année, salle, description, image | Rapide, mais trop pauvre pour BGH et CGI |
| **Complet** (conseillé) | le simple + statut, résumé, mots-clés, rareté, impact, source | Suffit pour les 5 défis |
| **Riche** | le complet + son, vidéo, objet 3D | Beau, mais long à remplir |

## Le format complet

| Champ | Exemple | Sert à |
|---|---|---|
| `id` | `peau-imprimee` | Tous : ne jamais le changer ensuite |
| `nom` | La peau imprimée en une nuit | Musée, CGI, Cyberg |
| `annee` | 2038 (entre 2006 et 2046) | Musée, CGI |
| `salle` | `sante` | Musée, myDiL |
| `statut` | `reel` ou `imagine` | CGI : deviner le vrai du faux |
| `resume` | Une phrase | Musée, Cyberg |
| `description` | 5 à 8 lignes | Musée |
| `image` | `/oeuvres/peau-imprimee.webp` | Musée, CGI |
| `imageAlt` | Dessin d'une imprimante de peau | Accessibilité |
| `credit` | Image générée par IA (Gemini) | Dire d'où vient l'image |
| `motsCles` | `["greffe"]` | Cyberg : la recherche |
| `rarete` | `commune`, `rare` ou `legendaire` | CGI : les cartes |
| `impact` | 12 (millions de personnes aidées), ou `null` | BGH : le chiffre à vérifier |
| `source` | un lien, ou `null` | Prouver les œuvres réelles |

## Trois règles

1. Une œuvre **réelle** a toujours une source et une vraie image, avec son auteur.
2. Une œuvre **imaginée** est annoncée comme imaginée. Son impact est inventé et son image vient d'une IA : on le dit.
3. Pour une œuvre réelle, si on ne connaît pas l'impact, on met `null`. On n'invente pas.

## Idées de salles

| Salle | `salle` | Idées réelles | Idées imaginées |
|---|---|---|---|
| Santé | `sante` | Vaccin à ARN messager (2020) | Peau imprimée en une nuit (2038) |
| Planète | `planete` | Interdiction de plastiques jetables en Europe (2021) | Batterie en algues (2031) |
| Espace | `espace` | Première image d'un trou noir (2019) | Potager sur la Lune (2042) |
| Quotidien | `quotidien` | Le smartphone tactile (2007) | Traducteur de gestes (2034) |
| Ensemble | `ensemble` | Accord de Paris sur le climat (2015) | Bibliothèque de tous les savoirs (2040) |

Visez **15 œuvres** : 3 par salle. Commencez par 5, une par salle, pour débloquer tout le monde.

## À créer en premier

`data/oeuvres.json` :

```json
[
  {
    "id": "peau-imprimee",
    "nom": "La peau imprimée en une nuit",
    "annee": 2038,
    "salle": "sante",
    "statut": "imagine",
    "resume": "Une peau neuve pour les grands brûlés.",
    "description": "À compléter.",
    "image": "/oeuvres/peau-imprimee.webp",
    "imageAlt": "Dessin d'une imprimante de peau",
    "credit": "Image générée par IA (Gemini)",
    "motsCles": ["greffe"],
    "rarete": "legendaire",
    "impact": 12,
    "source": null
  }
]
```

`lib/oeuvres.ts` :

```ts
import donnees from "@/data/oeuvres.json";

export type Salle = "sante" | "planete" | "espace" | "quotidien" | "ensemble";

export type Oeuvre = {
  id: string;
  nom: string;
  annee: number;
  salle: Salle;
  statut: "reel" | "imagine";
  resume: string;
  description: string;
  image: string;
  imageAlt: string;
  credit: string;
  motsCles: string[];
  rarete: "commune" | "rare" | "legendaire";
  impact: number | null;
  source: string | null;
};

export const oeuvres = donnees as Oeuvre[];
```

Les images vont dans `public/oeuvres/`.
