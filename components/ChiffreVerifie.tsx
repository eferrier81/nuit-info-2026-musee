import Link from "next/link";
import DerniereDecision from "@/components/verification/DerniereDecision";
import { oeuvres } from "@/lib/oeuvres";
import { anomalies, comptees, millions, totalImpact } from "@/lib/verification";

// Le chiffre de l'accueil, avec le lien qui montre d'où il vient.
export default function ChiffreVerifie() {
  const liste = comptees(oeuvres);
  return (
    <section className="chiffre" aria-labelledby="titre-chiffre">
      <h2 id="titre-chiffre">
        Nos œuvres imaginées ont aidé <strong>{millions(totalImpact(liste))}</strong> de personnes
      </h2>
      {anomalies(liste).length === 0 && (
        <p className="petit">✓ Calcul contrôlé : aucun doublon, aucune valeur manquante. Historique des corrections scellé.</p>
      )}
      <p className="doux">
        Ce chiffre est inventé, comme les {liste.length} œuvres qu&apos;il additionne. Mais le calcul, lui, se vérifie.
      </p>
      <p className="actions">
        <Link className="plein" href="/verification">
          Vérifier ce chiffre
        </Link>
      </p>
      <DerniereDecision />
    </section>
  );
}
