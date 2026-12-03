import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ListeOeuvres from "@/components/ListeOeuvres";
import { oeuvresDeSalle, salles } from "@/lib/salles";

export function generateStaticParams() {
  return salles.map(({ id }) => ({ salle: id }));
}

export async function generateMetadata({ params }: PageProps<"/salles/[salle]">): Promise<Metadata> {
  const { salle } = await params;
  const s = salles.find((x) => x.id === salle);
  return { title: s ? `Salle ${s.nom}` : "Salle introuvable" };
}

export default async function PageSalle({ params }: PageProps<"/salles/[salle]">) {
  const { salle } = await params;
  const s = salles.find((x) => x.id === salle);
  if (!s) notFound();

  return (
    <main className="salle" style={{ "--lumiere": s.lumiere } as React.CSSProperties}>
      <h1>{s.nom}</h1>
      <p>{s.phrase}</p>
      <ListeOeuvres liste={oeuvresDeSalle(s.id)} />
      <p>
        <Link href="/salles">Toutes les salles</Link>
      </p>
    </main>
  );
}
