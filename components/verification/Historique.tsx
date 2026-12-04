"use client";
import { controler, dateHeure, effacerDecisions, LIBELLES, tricher, useDecisions } from "@/lib/decisions";
import { millions } from "@/lib/verification";

export default function Historique() {
  const decisions = useDecisions();
  if (decisions.length === 0)
    return <p className="doux">Aucune décision pour l&apos;instant. Rejouez une erreur pour prendre la première.</p>;
  const controle = controler(decisions);
  return (
    <>
      {controle.etat === "intact" && (
        <p className="confirmation" role="status">
          🔒 Historique intact : {controle.scellees} décision{controle.scellees > 1 ? "s" : ""} scellée
          {controle.scellees > 1 ? "s" : ""}. Chacune porte l&apos;empreinte (SHA-256) de la précédente : on ne peut
          pas en modifier une sans que ça se voie.
        </p>
      )}
      {controle.etat === "falsifie" && (
        <p className="alerte" role="alert">
          ⚠ Historique falsifié à la ligne {controle.ligne} (« {controle.oeuvre} ») : son sceau ne correspond plus à
          son contenu. Cette décision et toutes les suivantes ne sont plus fiables.
        </p>
      )}
      <p className="actions">
        {controle.etat === "intact" && (
          <button type="button" onClick={tricher}>
            Essayer de tricher : modifier une ancienne décision
          </button>
        )}
        {controle.etat === "falsifie" && (
          <button type="button" onClick={effacerDecisions}>
            Repartir d&apos;un historique vide
          </button>
        )}
      </p>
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
            <th scope="col">Sceau</th>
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
              <td>
                <code title={d.sceau}>{d.sceau ? d.sceau.slice(0, 8) : "—"}</code>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </>
  );
}
