"use client";
import { dateHeure, LIBELLES, useDecisions } from "@/lib/decisions";
import { millions } from "@/lib/verification";

export default function Historique() {
  const decisions = useDecisions();
  if (decisions.length === 0)
    return <p className="doux">Aucune décision pour l&apos;instant. Rejouez une erreur pour prendre la première.</p>;
  return (
    <div className="defile historique" tabIndex={0} role="region" aria-label="Historique des décisions">
      <table>
        <caption className="doux petit">Gardé dans ce navigateur, la plus récente en premier.</caption>
        <thead>
          <tr>
            <th scope="col">Date et heure</th>
            <th scope="col">Œuvre en double</th>
            <th scope="col" className="nombre">
              Avec l&apos;erreur
            </th>
            <th scope="col" className="nombre">
              Corrigé
            </th>
            <th scope="col">Choix</th>
            <th scope="col">Motif</th>
          </tr>
        </thead>
        <tbody>
          {decisions.map((d, i) => (
            <tr key={`${d.date}-${i}`}>
              <td>{dateHeure(d.date)}</td>
              <td>{d.oeuvre}</td>
              <td className="nombre">{millions(d.avant)}</td>
              <td className="nombre">{millions(d.apres)}</td>
              <td>
                <span className={`etiquette ${d.choix === "corrige" ? "juste" : "douce"}`}>{LIBELLES[d.choix]}</span>
              </td>
              <td>{d.motif}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
