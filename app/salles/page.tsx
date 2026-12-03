import type { Metadata } from "next";
import Link from "next/link";
import ListeOeuvres from "@/components/ListeOeuvres";
import { oeuvresDeSalle, salles } from "@/lib/salles";

export const metadata: Metadata = { title: "Les salles" };

export default function PageSalles() {
  return (
    <main>
      <h1>Les salles</h1>
      {salles.map((s) => (
        <section key={s.id} className="salle" style={{ "--lumiere": s.lumiere } as React.CSSProperties}>
          <div>
            <h2>
              <Link href={`/salles/${s.id}`}>{s.nom}</Link>
            </h2>
            <p>{s.phrase}</p>
          </div>
          <ListeOeuvres liste={oeuvresDeSalle(s.id)} />
        </section>
      ))}
    </main>
  );
}
