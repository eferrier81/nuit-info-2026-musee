import type { Metadata } from "next";
import TableDeJeu from "@/components/casino/TableDeJeu";

export const metadata: Metadata = {
  title: "Vrai ou bluff ? · Le musée des réussites de l'Humanité",
  description:
    "Mise des jetons sans valeur : cette affirmation sur une œuvre du musée est-elle vraie, ou est-ce un bluff du Croupier IA ?",
};

export default async function PageCartes({ searchParams }: PageProps<"/cartes">) {
  const { oeuvre } = await searchParams;
  return (
    <main>
      <TableDeJeu oeuvreInitiale={typeof oeuvre === "string" ? oeuvre : undefined} />
    </main>
  );
}
