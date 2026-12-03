"use client";
import Image from "next/image";
import Link from "next/link";
import { memo, useState } from "react";
import CourbeStabilite from "@/components/CourbeStabilite";
import styles from "@/components/MemoSocle.module.css";
import { Etincelle, heure, MESSAGES, numeroDe, Pastille, texteEvenement } from "@/components/MemoSocleOutils";
import { CAPTEURS, CAUSES, dernier, etatDe, prevoir, SEUIL, type Cause, type Etat } from "@/lib/capteur";
import { basculerSon, declencher, normaliser, useReseau } from "@/lib/memosocle";
import type { Oeuvre } from "@/lib/oeuvres";

export default function MemoSocle({ oeuvre }: { oeuvre: Oeuvre }) {
  const reseau = useReseau();
  const socle = reseau?.socles[oeuvre.id] ?? null;
  const [choix, setChoix] = useState<Cause>("chaleur");

  const point = socle ? dernier(socle) : null;
  const valeur = point?.stabilite ?? null;
  const e: Etat = socle ? etatDe(socle) : "stable";
  const prevision = socle ? prevoir(socle) : null;
  const actif = socle?.cause ?? null;
  const causeAffichee = actif ?? choix;
  const evenements = reseau?.journal.filter((j) => j.socle === oeuvre.id).slice(0, 4) ?? [];
  const alerteEnCours = e === "efface" ? evenements.find((j) => j.type === "alerte") : undefined;

  // Plus le souvenir est instable, plus l'image devient floue. Arrondi au
  // demi-pixel : l'image n'est redessinée que si le flou change vraiment.
  const flou = valeur === null ? 0 : Math.round(Math.max(0, 85 - valeur) * 0.7) / 2;

  const choisir = (c: Cause) => {
    setChoix(c);
    if (actif) declencher(oeuvre.id, c);
  };

  return (
    <section className={styles.socle} data-etat={e} aria-labelledby="titre-socle">
      <Vitrine oeuvre={oeuvre} flou={flou} ferme={e === "efface"} />

      {/* Juste sous la vitrine : on la voit se fermer, et l'alerte ne déplace pas le bouton. */}
      <div className={styles.commandes}>
        <fieldset className={styles.causes} disabled={!socle}>
          <legend className="doux petit">Cause du dépassement</legend>
          {(Object.keys(CAUSES) as Cause[]).map((c) => (
            <label key={c}>
              <input
                type="radio"
                name="cause"
                value={c}
                checked={causeAffichee === c}
                onChange={() => choisir(c)}
              />
              <span>{CAUSES[c].nom}</span>
            </label>
          ))}
        </fieldset>
        <div className={styles.boutons}>
          <button
            className={actif ? "plein" : undefined}
            disabled={!socle}
            aria-pressed={actif !== null}
            onClick={() => (actif ? normaliser(oeuvre.id) : declencher(oeuvre.id, choix))}
          >
            {actif ? "Revenir à la normale" : "Simuler un dépassement"}
          </button>
          <button disabled={!reseau} aria-pressed={reseau?.son ?? false} onClick={basculerSon}>
            {reseau?.son ? "Son de l'alerte : activé" : "Son de l'alerte : coupé"}
          </button>
        </div>
        <p className="doux petit">{CAUSES[causeAffichee].explication}</p>
        <p className={styles.prevision} data-visible={prevision !== null}>
          {prevision?.sens === "baisse" && `Au rythme actuel, sous le seuil dans ${prevision.dans} s environ.`}
          {prevision?.sens === "remonte" && `Ça remonte : réouverture prévue dans ${prevision.dans} s environ.`}
        </p>
      </div>

      <div className={styles.panneau}>
        <h2 id="titre-socle" className={styles.oeuvre}>
          <span className="doux petit">Sous l&apos;œuvre</span>
          <Link href={`/oeuvres/${oeuvre.id}`}>{oeuvre.nom}</Link>
        </h2>

        <p className={styles.grand}>
          <span className="doux petit">Stabilité du souvenir</span>
          <span className={styles.valeur}>{valeur === null ? "…" : `${valeur} %`}</span>
        </p>

        <p>
          <Pastille etat={e} attente={valeur === null} />
        </p>
        <p role="status" className={styles.message}>
          {valeur === null ? "Mesure en cours…" : MESSAGES[e].texte}
        </p>

        {alerteEnCours && (
          <p className={styles.garde}>
            <strong>Garde prévenue à {heure(alerteEnCours.heure)}.</strong> Socle n° {numeroDe(oeuvre.id)}, salle
            et œuvre envoyées sur son téléphone.
          </p>
        )}

        <ul className={styles.mesures}>
          {CAPTEURS.map((c) => (
            <li key={c.cle}>
              <span className="doux petit">{c.nom}</span>
              <span className={styles.chiffre}>
                {point ? point.mesure[c.cle].toFixed(c.decimales).replace(".", ",") : "…"}
                <small> {c.unite}</small>
              </span>
              <Etincelle valeurs={socle?.historique.map((p) => p.mesure[c.cle]) ?? []} />
              <span className="doux petit">{c.cible}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className={styles.courbe}>
        <h2>La dernière minute</h2>
        <CourbeStabilite points={socle?.historique ?? []} seuil={SEUIL} />

        <div className={styles.suite}>
          <div>
            <h3>Journal de ce socle</h3>
            {evenements.length === 0 ? (
              <p className="doux">Rien à signaler depuis votre arrivée.</p>
            ) : (
              <ol className={styles.journal}>
                {evenements.map((j) => (
                  <li key={j.n} data-type={j.type}>
                    <time dateTime={new Date(j.heure).toISOString()}>{heure(j.heure)}</time>
                    <span>{texteEvenement(j)}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
          <p>
            <Link className="plein" href="/capteur/controle">
              Salle de contrôle : les 15 socles en direct
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}

// La vitrine ne se redessine que si le flou ou la fermeture changent.
const Vitrine = memo(function Vitrine({ oeuvre, flou, ferme }: { oeuvre: Oeuvre; flou: number; ferme: boolean }) {
  return (
    <div className={styles.vitrine}>
      <div className={styles.cadre}>
        <Image
          src={oeuvre.image}
          alt={oeuvre.imageAlt}
          fill
          sizes="(max-width: 820px) 90vw, 640px"
          preload
          style={{ filter: flou ? `blur(${flou}px) saturate(${Math.max(0.2, 1 - flou / 12)})` : undefined }}
        />
        <div className={styles.verre} aria-hidden="true" />
        <div className={styles.volet} aria-hidden={!ferme}>
          <span>Vitrine fermée</span>
          <span className="petit">Le socle protège le souvenir en attendant la garde.</span>
        </div>
      </div>
      <div className={styles.base}>
        <span className={styles.led} aria-hidden="true" />
        <span>MémoSocle n° {numeroDe(oeuvre.id)}</span>
        <span className="doux petit">capteurs actifs</span>
      </div>
    </div>
  );
});
