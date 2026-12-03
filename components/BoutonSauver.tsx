"use client";
import { sauverSouvenir, useSouvenirs } from "@/lib/souvenirs";

export default function BoutonSauver({ id }: { id: string }) {
  const sauve = useSouvenirs().includes(id);
  return (
    <button className="plein" aria-disabled={sauve} onClick={() => sauverSouvenir(id)}>
      {sauve ? "Souvenir sauvé" : "Sauver ce souvenir"}
    </button>
  );
}
