# BGH : vérifier un chiffre

**Équipe :** 2 personnes. **Branche :** `defi/bgh`. **Lot :** 300 €.

## L'idée

L'accueil affiche : **« Nos œuvres imaginées ont aidé X millions de personnes »**. À côté, un bouton **Vérifier ce chiffre** montre d'où il vient. Si une œuvre est comptée deux fois, on le voit et on peut corriger.

Seules les œuvres imaginées ont un impact inventé : il faut l'écrire clairement.

## Étapes

1. Créer `lib/verification.ts`.
2. Afficher le total sur l'accueil, avec le bouton.
3. Créer `app/verification/page.tsx` avec le tableau : œuvre, impact, total.
4. Ajouter un bouton **Rejouer une erreur** : il ajoute une œuvre en double.
5. Montrer **avant** et **après** : par exemple 24 millions, puis 12 millions.
6. Proposer deux choix : **Accepter la correction** ou **Laisser à vérifier**.
7. Demander un motif, puis l'ajouter à un historique avec la date et l'heure.

L'historique peut rester dans le navigateur (`localStorage`). Si on a le temps, on le met dans la base de données.

## Code de départ (testé)

`lib/verification.ts` :

```ts
import type { Oeuvre } from "@/lib/oeuvres";

export function totalImpact(liste: Oeuvre[]): number {
  return liste.reduce((somme, o) => somme + (o.impact ?? 0), 0);
}

export function anomalies(liste: Oeuvre[]) {
  const vus = new Set<string>();
  const resultat: { id: string; type: "doublon" | "manquant" | "negatif" }[] = [];
  for (const o of liste) {
    if (vus.has(o.id)) resultat.push({ id: o.id, type: "doublon" });
    vus.add(o.id);
    if (o.impact === null) resultat.push({ id: o.id, type: "manquant" });
    else if (o.impact < 0) resultat.push({ id: o.id, type: "negatif" });
  }
  return resultat;
}

export function sansDoublons(liste: Oeuvre[]): Oeuvre[] {
  return [...new Map(liste.map((o) => [o.id, o])).values()];
}
```

Pour rejouer l'erreur : `const avecErreur = [...oeuvres, oeuvres[0]]`.

Pour une œuvre réelle, un impact absent est normal : ne l'affichez pas comme une erreur.

## Ce que le jury note

- [ ] Le contrôle fait vraiment partie du musée
- [ ] La preuve est claire : sources et calcul visibles
- [ ] L'effet montré est juste : avant et après
- [ ] Le visiteur choisit, et son choix reste consultable avec son motif

Un seul chiffre et un seul contrôle suffisent.

## C'est fini quand

Quelqu'un hors de l'équipe trouve le doublon et le corrige sans aide.

## Ce qui est fait

| Fichier | Rôle |
|---|---|
| `lib/verification.ts` | La règle de calcul, le contrôle (`anomalies`) et la correction (`sansDoublons`) |
| `lib/decisions.ts` | L'historique des décisions, dans le `localStorage` du navigateur |
| `components/ChiffreVerifie.tsx` | Le chiffre sur l'accueil, le bouton **Vérifier ce chiffre** et la dernière décision |
| `app/verification/page.tsx` | La page du contrôle (règle, sources, rejeu, historique) |
| `components/verification/` | Le rejeu de l'erreur et le tableau de l'historique |

Le chiffre : la somme des impacts des 8 œuvres imaginées, soit **515 millions**. Les 7 œuvres réelles ont un impact `null` : elles ne comptent pas, et ce n'est pas une erreur.

## Pour le jury : où trouver le contrôle et comment le rejouer

1. Sur l'accueil, sous l'ouverture : « Nos œuvres imaginées ont aidé 515 millions de personnes ». Cliquer **Vérifier ce chiffre** (ou **Vérifier** dans le menu).
2. Parties 1 et 2 : la règle de calcul (`12 + 45 + … = 515`) et le tableau des données sources.
3. Partie 3 : choisir une œuvre, puis **Rejouer une erreur**. L'œuvre est ajoutée une deuxième fois. Le contrôle détecte le doublon, le surligne et compare : par exemple 527 millions avec l'erreur, 515 millions après correction (12 millions de trop).
4. Écrire un motif, puis **Accepter la correction** ou **Laisser à vérifier**.
5. Partie 4 : la décision apparaît dans l'historique avec la date, l'heure, l'avant, l'après, le choix et le motif. La dernière décision s'affiche aussi sur l'accueil.

Trois captures suffisent : le chiffre sur l'accueil, le doublon avec l'avant et l'après, l'historique avec la décision.
