import type { Metadata } from "next";
import Link from "next/link";
import { oeuvres } from "@/lib/oeuvres";
import { libelleStatut, salleDe } from "@/lib/salles";

export const metadata: Metadata = { title: "La frise" };

const parDate = [...oeuvres].sort((a, b) => a.annee - b.annee);

export default function PageFrise() {
  return (
    <main>
      <h1>De 2006 à 2046</h1>
      <p>Les réussites déjà vécues, puis nos souvenirs du futur.</p>
      <ol className="frise">
        {parDate.map((o) => (
          <li key={o.id} style={{ "--lumiere": salleDe(o).lumiere } as React.CSSProperties}>
            <Link href={`/oeuvres/${o.id}`}>
              <span className="annee">{o.annee}</span>
              <span>
                <span className="nom">{o.nom}</span>
                <span className="doux">
                  {libelleStatut(o)}, salle {salleDe(o).nom}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </main>
  );
}
