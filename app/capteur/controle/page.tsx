import type { Metadata } from "next";
import Link from "next/link";
import SalleControle from "@/components/SalleControle";

export const metadata: Metadata = {
  title: "Salle de contrôle des MémoSocles",
  description: "Les 15 MémoSocles du musée en direct : l'état de chaque souvenir et le journal des alertes.",
};

export default function PageControle() {
  return (
    <main>
      <p className="doux">
        <Link href="/capteur">Le MémoSocle</Link> · salle de contrôle
      </p>
      <h1>Les 15 socles, en direct</h1>
      <p>
        L&apos;écran de la garde. Chaque carte est un socle sous une œuvre. Dès qu&apos;un souvenir s&apos;efface, sa
        vitrine se ferme et l&apos;alerte s&apos;inscrit dans le journal. Cliquez sur une carte pour ouvrir son socle.
      </p>
      <SalleControle />
      <p className="doux petit">Démonstration : les mesures sont simulées, aucun vrai capteur n&apos;est branché.</p>
    </main>
  );
}
