"use client";
import { useEffect, useRef, useState } from "react";
import { ajouterDecision, LIBELLES, type Choix } from "@/lib/decisions";
import { accomplir } from "@/lib/mission";
import type { Oeuvre } from "@/lib/oeuvres";
import { anomalies, millions, sansDoublons, totalImpact } from "@/lib/verification";

const MOTIF_MAX = 200;

type Fait = { choix: Choix; garde: boolean };

// Ajoute une œuvre en double, montre l'effet sur le total, puis demande une décision.
export default function Rejeu({ liste }: { liste: Oeuvre[] }) {
  const [choisie, setChoisie] = useState(liste[0].id);
  const [double, setDouble] = useState<Oeuvre | null>(null);
  const [motif, setMotif] = useState("");
  const [manque, setManque] = useState(false);
  const [fait, setFait] = useState<Fait | null>(null);
  const champ = useRef<HTMLTextAreaElement>(null);

  const retour = useRef<HTMLParagraphElement>(null);

  // Après la décision, le bouton disparaît : on amène le visiteur au résultat.
  useEffect(() => {
    if (fait) retour.current?.focus();
  }, [fait]);

  // Le double est rangé juste sous l'original, pour qu'il se voie.
  const rang = double ? liste.indexOf(double) + 1 : -1;
  const avecErreur = double ? [...liste.slice(0, rang), double, ...liste.slice(rang)] : liste;
  const trouvees = anomalies(avecErreur);
  const idDouble = trouvees.find((a) => a.type === "doublon")?.id;
  const corrigee = sansDoublons(avecErreur);
  const avant = totalImpact(avecErreur);
  const apres = totalImpact(corrigee);
  const affichee = fait?.choix === "corrige" ? corrigee : avecErreur;

  function rejouer() {
    setDouble(liste.find((o) => o.id === choisie) ?? null);
    setMotif("");
    setManque(false);
    setFait(null);
  }

  function decider(choix: Choix) {
    if (!double) return;
    const texte = motif.trim();
    if (!texte) {
      setManque(true);
      champ.current?.focus();
      return;
    }
    accomplir("verifie");
    const garde = ajouterDecision({
      date: new Date().toISOString(),
      oeuvre: double.nom,
      avant,
      apres,
      choix,
      motif: texte,
    });
    setManque(false);
    setFait({ choix, garde });
  }

  return (
    <>
      <p>
        <label htmlFor="oeuvre-double">Œuvre à compter deux fois</label>
      </p>
      <p className="actions">
        <select id="oeuvre-double" value={choisie} onChange={(e) => setChoisie(e.target.value)}>
          {liste.map((o) => (
            <option key={o.id} value={o.id}>
              {o.nom}
            </option>
          ))}
        </select>
        <button className="plein" onClick={rejouer}>
          Rejouer une erreur
        </button>
      </p>

      <div aria-live="polite">
        {double && !fait && (
          <p className="alerte">
            <strong>Erreur trouvée :</strong> « {double.nom} » est comptée deux fois. Le total a{" "}
            {millions(avant - apres)} de trop.
          </p>
        )}
        {fait && (
          <p className="confirmation" ref={retour} tabIndex={-1}>
            <strong>{LIBELLES[fait.choix]}.</strong>{" "}
            {fait.choix === "corrige"
              ? `Le doublon est retiré : le total revient à ${millions(apres)}.`
              : "Le doublon reste affiché, avec la mention « à vérifier »."}{" "}
            {fait.garde
              ? "Votre décision est dans l'historique."
              : "Votre navigateur refuse de garder l'historique : il disparaîtra à la fermeture de la page."}
          </p>
        )}
      </div>

      {double && (
        <>
          <div className="comparaison">
            <div className="carte-chiffre erreur">
              <p className="doux">Avec l&apos;erreur</p>
              <p className="grand">{millions(avant)}</p>
            </div>
            <div className="carte-chiffre juste">
              <p className="doux">Après correction</p>
              <p className="grand">{millions(apres)}</p>
            </div>
          </div>

          <div className="defile" tabIndex={0} role="region" aria-label="Œuvres comptées">
            <table>
              <caption className="doux petit">
                {fait?.choix === "corrige" ? "Les œuvres comptées après correction." : "Les œuvres comptées avec l'erreur."}
              </caption>
              <thead>
                <tr>
                  <th scope="col">Œuvre</th>
                  <th scope="col" className="nombre">
                    Personnes aidées
                  </th>
                </tr>
              </thead>
              <tbody>
                {affichee.map((o, i) => {
                  const enTrop = affichee === avecErreur && i === rang;
                  return (
                    <tr key={`${o.id}-${i}`} className={enTrop ? "en-trop" : affichee === avecErreur && o.id === idDouble ? "concernee" : undefined}>
                      <td>
                        {o.nom}
                        {enTrop && <span className="etiquette">{fait ? "À vérifier" : "En trop"}</span>}
                        {!enTrop && affichee === avecErreur && o.id === idDouble && <span className="etiquette douce">Comptée deux fois</span>}
                      </td>
                      <td className="nombre">{millions(o.impact ?? 0)}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">Total</th>
                  <td className="nombre">
                    <strong>{millions(totalImpact(affichee))}</strong>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </>
      )}

      {double && !fait && (
        <div className="decision">
          <h3>Votre décision</h3>
          <label htmlFor="motif">Pourquoi ? (obligatoire)</label>
          <textarea
            id="motif"
            ref={champ}
            rows={3}
            maxLength={MOTIF_MAX}
            value={motif}
            onChange={(e) => setMotif(e.target.value)}
            aria-invalid={manque}
            aria-describedby={manque ? "motif-manque" : undefined}
            placeholder="Exemple : l'œuvre apparaît deux fois dans la liste."
          />
          {manque && (
            <p id="motif-manque" className="alerte" role="alert">
              Écrivez un motif avant de choisir.
            </p>
          )}
          <p className="actions">
            <button className="plein" onClick={() => decider("corrige")}>
              Accepter la correction
            </button>
            <button onClick={() => decider("a-verifier")}>Laisser à vérifier</button>
          </p>
        </div>
      )}
    </>
  );
}
