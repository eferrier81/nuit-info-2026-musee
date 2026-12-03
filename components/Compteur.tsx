"use client";
import { oeuvres } from "@/lib/oeuvres";
import { useSouvenirs } from "@/lib/souvenirs";

export default function Compteur() {
  const sauves = useSouvenirs();
  const n = oeuvres.filter((o) => sauves.includes(o.id)).length;
  return (
    <p className="compteur">
      {n} sur {oeuvres.length} souvenirs sauvés
    </p>
  );
}
