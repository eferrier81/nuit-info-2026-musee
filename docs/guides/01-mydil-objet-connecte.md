# myDiL : le MémoSocle

**Équipe :** 2 personnes. **Branche :** `defi/mydil`. **Lot :** 25, 20 ou 15 € par membre.

## L'idée

Le sujet dit que nos souvenirs du futur s'effacent. Le **MémoSocle** est un socle placé sous chaque œuvre. Il mesure la température, l'humidité et la lumière, puis calcule si le souvenir reste stable. S'il s'efface, il donne l'alerte.

## Étapes

1. Créer `lib/capteur.ts` : les fausses mesures.
2. Créer `app/capteur/page.tsx` : la page en direct.
3. Présenter l'objet : nom, mesures, emplacement, utilité.
4. Ajouter une courbe des 60 dernières secondes.
5. Ajouter une réaction : couleur, message et vitrine qui se ferme.
6. Ajouter un lien depuis les œuvres.

## Code de départ (testé)

`lib/capteur.ts` :

```ts
export const SEUIL = 60;

export type Mesure = { temperature: number; humidite: number; lumiere: number };

export function mesurer(t: number): Mesure {
  const cycle = Math.sin(t / 60);
  const bruit = () => (Math.random() - 0.5) * 0.4;
  return {
    temperature: 20 + cycle * 1.5 + bruit(),
    humidite: 50 + cycle * 4 + bruit(),
    lumiere: 50 + Math.sin(t / 25) * 10 + bruit(),
  };
}

export function stabilite(m: Mesure): number {
  const perte =
    Math.abs(m.temperature - 20) * 4 +
    Math.abs(m.humidite - 50) * 1 +
    Math.max(0, m.lumiere - 50) * 0.5;
  return Math.round(Math.max(0, 100 - perte));
}
```

`app/capteur/page.tsx` :

```tsx
"use client";
import { useEffect, useState } from "react";
import { mesurer, SEUIL, stabilite, type Mesure } from "@/lib/capteur";

export default function Capteur() {
  const [mesure, setMesure] = useState<Mesure | null>(null);
  const [surchauffe, setSurchauffe] = useState(false);

  useEffect(() => {
    let t = 0;
    const horloge = setInterval(() => {
      t += 1;
      const m = mesurer(t);
      setMesure(surchauffe ? { ...m, temperature: m.temperature + 12 } : m);
    }, 1000);
    return () => clearInterval(horloge);
  }, [surchauffe]);

  const valeur = mesure ? stabilite(mesure) : null;
  const alerte = valeur !== null && valeur < SEUIL;

  return (
    <main>
      <h1>Le MémoSocle</h1>
      <p>Stabilité du souvenir : {valeur === null ? "mesure en cours" : `${valeur} %`}</p>
      <p role="status">{alerte ? "Alerte : ce souvenir s'efface !" : "Tout va bien."}</p>
      <button onClick={() => setSurchauffe(!surchauffe)}>
        {surchauffe ? "Revenir à la normale" : "Simuler un dépassement"}
      </button>
    </main>
  );
}
```

En temps normal, la stabilité reste autour de 85 à 100 %. Avec le bouton, elle passe sous 60 % en une seconde environ.

## Ce que le jury note (sur 20)

- [ ] Objet utile pour le sujet : 5
- [ ] Mesures crédibles, qui varient doucement : 4
- [ ] Affichage en direct et lisible : 4
- [ ] Réaction au seuil et bouton **Simuler un dépassement** : 4
- [ ] Originalité et finition : 3

## C'est fini quand

La page change seule, le bouton déclenche l'alerte, et on comprend l'objet en 10 secondes.
