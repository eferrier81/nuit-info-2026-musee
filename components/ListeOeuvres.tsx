import Link from "next/link";
import Tableau from "@/components/Tableau";
import type { Oeuvre } from "@/lib/oeuvres";
import { libelleStatut } from "@/lib/salles";

export default function ListeOeuvres({ liste }: { liste: Oeuvre[] }) {
  return (
    <ul className="galerie">
      {liste.map((o) => (
        <li key={o.id}>
          <Link href={`/oeuvres/${o.id}`}>
            <Tableau oeuvre={o} sizes="(max-width: 820px) 90vw, 420px" decoratif />
            <span className="nom">{o.nom}</span>
            <span className="doux">
              {o.annee}, {libelleStatut(o).toLowerCase()}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
