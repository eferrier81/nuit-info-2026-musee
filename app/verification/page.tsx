import type { Metadata } from "next";
import Link from "next/link";
import Historique from "@/components/verification/Historique";
import Rejeu from "@/components/verification/Rejeu";
import { oeuvres } from "@/lib/oeuvres";
import { anomalies, comptees, millions, totalImpact } from "@/lib/verification";

export const metadata: Metadata = {
  title: "Vérifier le chiffre",
  description: "D'où vient le chiffre de l'accueil, comment une erreur le change, et comment la corriger.",
};

export default function PageVerification() {
  const liste = comptees(oeuvres);
  const total = totalImpact(liste);
  const erreurs = anomalies(liste);
  const reelles = oeuvres.length - liste.length;

  return (
    <main className="verification">
      <p className="doux">Défi BGH · vérifier un chiffre</p>
      <h1>{millions(total)} de personnes ?</h1>
      <p>
        L&apos;accueil dit que nos œuvres imaginées ont aidé {millions(total)} de personnes. Voici d&apos;où vient ce
        chiffre, et ce qui se passe si une œuvre est comptée deux fois.
      </p>
      <p className="doux">Les impacts sont inventés, comme ces œuvres. Seul le calcul est vérifié ici.</p>

      <h2>1. La règle de calcul</h2>
      <p>On additionne les personnes aidées par chaque œuvre imaginée. Chaque œuvre compte une seule fois.</p>
      <p className="formule">
        {liste.map((o) => o.impact ?? 0).join(" + ")} = <strong>{total}</strong> millions
      </p>

      <h2>2. Les données</h2>
      <div className="defile" tabIndex={0} role="region" aria-label="Données du calcul">
        <table>
          <caption className="doux petit">
            Source : le fichier <code>data/oeuvres.json</code> du musée, champ <code>impact</code>, en millions.
          </caption>
          <thead>
            <tr>
              <th scope="col">Œuvre</th>
              <th scope="col">Année</th>
              <th scope="col" className="nombre">
                Personnes aidées
              </th>
            </tr>
          </thead>
          <tbody>
            {liste.map((o) => (
              <tr key={o.id}>
                <td>
                  <Link href={`/oeuvres/${o.id}`}>{o.nom}</Link>
                </td>
                <td>{o.annee}</td>
                <td className="nombre">{o.impact === null ? "Manquant" : millions(o.impact)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colSpan={2}>
                Total
              </th>
              <td className="nombre">
                <strong>{millions(total)}</strong>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="doux">
        Les {reelles} œuvres réelles ne comptent pas : on ne leur invente pas d&apos;impact.
      </p>
      <p className={erreurs.length === 0 ? "confirmation" : "alerte"}>
        {erreurs.length === 0
          ? "Contrôle du fichier : aucun doublon, aucune valeur manquante, aucune valeur négative."
          : `Contrôle du fichier : ${erreurs.length} problème${erreurs.length > 1 ? "s" : ""} à corriger.`}
      </p>

      <h2>3. Rejouer une erreur</h2>
      <p>Choisissez une œuvre. Elle sera ajoutée une deuxième fois, et le contrôle devra la retrouver.</p>
      <Rejeu liste={liste} />

      <h2>4. L&apos;historique des décisions</h2>
      <Historique />

      <p>
        <Link href="/">Retour à l&apos;accueil</Link>
      </p>
    </main>
  );
}
