import Image from "next/image";
import MarqueSauve from "@/components/MarqueSauve";
import type { Oeuvre } from "@/lib/oeuvres";
import { salleDe } from "@/lib/salles";

type Props = { oeuvre: Oeuvre; sizes: string; decoratif?: boolean; tot?: boolean };

// Composant serveur : seul le petit marqueur « sauvé » part dans le navigateur.
export default function Tableau({ oeuvre, sizes, decoratif, tot }: Props) {
  return (
    <MarqueSauve
      id={oeuvre.id}
      className="tableau"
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
    </MarqueSauve>
  );
}
