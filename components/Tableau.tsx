"use client";
import Image from "next/image";
import type { Oeuvre } from "@/lib/oeuvres";
import { salleDe } from "@/lib/salles";
import { useSouvenirs } from "@/lib/souvenirs";

type Props = { oeuvre: Oeuvre; sizes: string; decoratif?: boolean; tot?: boolean };

export default function Tableau({ oeuvre, sizes, decoratif, tot }: Props) {
  const sauve = useSouvenirs().includes(oeuvre.id);
  return (
    <span
      className="tableau"
      data-sauve={sauve}
      style={{ "--lumiere": salleDe(oeuvre).lumiere } as React.CSSProperties}
    >
      <span className="cadre">
        <Image
          src={oeuvre.image}
          alt={decoratif ? "" : oeuvre.imageAlt}
          fill
          sizes={sizes}
          preload={tot}
        />
      </span>
    </span>
  );
}
