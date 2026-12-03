import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import BoutonSauver from "@/components/BoutonSauver";
import Tableau from "@/components/Tableau";
import { oeuvres } from "@/lib/oeuvres";
import { libelleStatut, salleDe } from "@/lib/salles";

export function generateStaticParams() {
  return oeuvres.map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: PageProps<"/oeuvres/[id]">): Promise<Metadata> {
  const { id } = await params;
  const o = oeuvres.find((x) => x.id === id);
  return { title: o?.nom ?? "Œuvre introuvable", description: o?.resume };
}

export default async function PageOeuvre({ params }: PageProps<"/oeuvres/[id]">) {
  const { id } = await params;
  const oeuvre = oeuvres.find((o) => o.id === id);
  if (!oeuvre) notFound();
  const salle = salleDe(oeuvre);

  return (
    <main className="fiche" style={{ "--lumiere": salle.lumiere } as React.CSSProperties}>
      <Tableau oeuvre={oeuvre} sizes="(max-width: 820px) 90vw, 680px" tot />
      <div className="texte">
        <p className="annee">{oeuvre.annee}</p>
        <h1>{oeuvre.nom}</h1>
        <p className="doux">
          {libelleStatut(oeuvre)}, salle <Link href={`/salles/${salle.id}`}>{salle.nom}</Link>
        </p>
        <p>{oeuvre.description}</p>
        <p>
          <BoutonSauver id={oeuvre.id} />
        </p>
        <p className="doux petit">
          {oeuvre.credit}
          {oeuvre.source && (
            <>
              . <a href={oeuvre.source}>Voir la source</a>
            </>
          )}
        </p>
        <p>
          <Link href={`/couloir#${oeuvre.id}`}>La voir dans la visite 3D</Link>
        </p>
        <p>
          <Link href={`/capteur?oeuvre=${oeuvre.id}`}>Voir son MémoSocle : ce souvenir est-il stable ?</Link>
        </p>
      </div>
    </main>
  );
}
