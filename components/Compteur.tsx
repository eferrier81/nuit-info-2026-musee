"use client";
import { useSouvenirs } from "@/lib/souvenirs";

// Reçoit seulement les id des œuvres, pas toutes leurs données.
export default function Compteur({ ids }: { ids: string[] }) {
  const sauves = new Set(useSouvenirs());
  const n = ids.filter((id) => sauves.has(id)).length;
  return (
    <p className="compteur">
      {n} sur {ids.length} souvenirs sauvés
    </p>
  );
}
