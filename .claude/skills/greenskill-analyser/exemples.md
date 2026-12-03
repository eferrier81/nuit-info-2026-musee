# Exemples avant / après

Chaque exemple donne le même résultat avant et après.

## 1. Appel réseau dans une boucle

Avant : un appel par œuvre.

```ts
const fiches = [];
for (const id of ids) {
  const r = await fetch(`/api/oeuvres/${id}`);
  fiches.push(await r.json());
}
```

Après : un seul appel groupé.

```ts
const r = await fetch(`/api/oeuvres?ids=${ids.join(",")}`);
const fiches = await r.json();
```

Gain attendu : n appels → 1 appel.

## 2. `setInterval` jamais arrêté

Avant : l'horloge continue après avoir quitté la page, et une de plus s'ajoute à chaque visite.

```tsx
useEffect(() => {
  setInterval(() => setHeure(new Date()), 1000);
}, []);
```

Après : on la nettoie à la fermeture.

```tsx
useEffect(() => {
  const id = setInterval(() => setHeure(new Date()), 1000);
  return () => clearInterval(id);
}, []);
```

## 3. Recherche dans une liste, dans une boucle

Avant : pour chaque œuvre, on parcourt toute la liste des souvenirs.

```ts
const n = oeuvres.filter((o) => sauves.includes(o.id)).length;
```

Après : un `Set` construit une fois.

```ts
const dejaSauves = new Set(sauves);
const n = oeuvres.filter((o) => dejaSauves.has(o.id)).length;
```

Coût : n × m → n + m.

## 4. Image trop lourde

Avant :

```tsx
<img src="/oeuvres/fleuve.png" alt="Le fleuve" />
```

Après : WebP, taille adaptée, chargement différé.

```tsx
<Image src="/oeuvres/fleuve.webp" alt="Le fleuve" width={800} height={600} sizes="(max-width: 600px) 100vw, 800px" />
```

## 5. Trop de code envoyé au navigateur

Avant : toute la page est envoyée au navigateur pour un seul bouton.

```tsx
"use client";
export default function Page() {
  return (
    <main>
      <LongTexte />
      <button onClick={sauver}>Sauver</button>
    </main>
  );
}
```

Après : seul le bouton est un composant client.

```tsx
// app/page.tsx (serveur)
export default function Page() {
  return (
    <main>
      <LongTexte />
      <BoutonSauver />
    </main>
  );
}
```

## 6. `SELECT *`

Avant :

```sql
SELECT * FROM oeuvres;
```

Après :

```sql
SELECT id, nom, annee FROM oeuvres ORDER BY annee LIMIT 50;
```

## 7. Même calcul refait sans arrêt

Avant : la même recherche deux fois dans la même page.

```ts
export async function generateMetadata({ params }) {
  const o = oeuvres.find((x) => x.id === params.id);
  return { title: o?.nom };
}
export default function Page({ params }) {
  const o = oeuvres.find((x) => x.id === params.id);
}
```

Après : une `Map` construite une fois, partagée.

```ts
// lib/oeuvres.ts
export const oeuvreParId = new Map(oeuvres.map((o) => [o.id, o]));
// page
const o = oeuvreParId.get(id);
```

## 8. Grosse bibliothèque pour peu de choses

Avant :

```ts
import moment from "moment";
const texte = moment(date).format("D MMMM YYYY");
```

Après : l'API du navigateur.

```ts
const texte = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" }).format(date);
```
