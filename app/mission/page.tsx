import type { Metadata } from "next";
import PanneauMission from "@/components/PanneauMission";
import { oeuvres } from "@/lib/oeuvres";

export const metadata: Metadata = {
  title: "La mission",
  description: "Restaurer le musée : sauver les souvenirs et réussir les quatre missions des défis.",
};

export default function PageMission() {
  return (
    <main>
      <p className="doux">La mission</p>
      <h1>Restaurer le musée</h1>
      <p>
        Nous revenons de 2046 et nos souvenirs s&apos;effacent. Chaque partie du musée vous aide à les retrouver :
        sauvez les œuvres, surveillez les socles, vérifiez les chiffres, déjouez les bluffs et laissez une IA vous
        guider.
      </p>
      <PanneauMission total={oeuvres.length} />
    </main>
  );
}
