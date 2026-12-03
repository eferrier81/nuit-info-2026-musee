"use client";
import Image from "next/image";
import Link from "next/link";
import { memo, useEffect, useRef, useState } from "react";
import styles from "@/components/MemoSocle.module.css";
import { Etincelle, heure, nomDe, numeroDe, Pastille, texteEvenement } from "@/components/MemoSocleOutils";
import { CAUSES, dernier, etatDe, prevoir, type Socle } from "@/lib/capteur";
import { basculerSon, incidentAuHasard, toutNormaliser, useReseau } from "@/lib/memosocle";
import type { Oeuvre } from "@/lib/oeuvres";
import { parcours, salleDe } from "@/lib/salles";

export default function SalleControle() {
  const reseau = useReseau();
  const ecran = useRef<HTMLDivElement>(null);
  const [pleinEcran, setPleinEcran] = useState(false);

  useEffect(() => {
    const suivre = () => setPleinEcran(document.fullscreenElement === ecran.current);
    document.addEventListener("fullscreenchange", suivre);
    return () => document.removeEventListener("fullscreenchange", suivre);
  }, []);

  const basculerEcran = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void ecran.current?.requestFullscreen?.().catch(() => {});
  };

  const socles = reseau ? parcours.map((o) => reseau.socles[o.id]) : [];
  const compte = { stable: 0, fragile: 0, efface: 0 };
  socles.forEach((s) => (compte[etatDe(s)] += 1));
  const enIncident = socles.some((s) => s.cause);
  const derniereAlerte = reseau?.journal.find((j) => j.type === "alerte");

  return (
    <div ref={ecran} className={styles.controle}>
      <div className={styles.barre}>
        <p className={styles.bilan} aria-live="off">
          {reseau ? (
            <>
              <span>
                <strong>{compte.stable}</strong> stables
              </span>
              <span>
                <strong>{compte.fragile}</strong> à surveiller
              </span>
              <span data-alerte={compte.efface > 0}>
                <strong>{compte.efface}</strong> en alerte
              </span>
            </>
          ) : (
            "Connexion aux socles…"
          )}
        </p>
        <div className={styles.boutons}>
          <button className="plein" disabled={!reseau} onClick={() => incidentAuHasard()}>
            Provoquer un incident au hasard
          </button>
          <button disabled={!enIncident} onClick={toutNormaliser}>
            Tout remettre à la normale
          </button>
          <button disabled={!reseau} aria-pressed={reseau?.son ?? false} onClick={basculerSon}>
            {reseau?.son ? "Son : activé" : "Son : coupé"}
          </button>
          <button aria-pressed={pleinEcran} onClick={basculerEcran}>
            {pleinEcran ? "Quitter le plein écran" : "Plein écran"}
          </button>
        </div>
      </div>

      <p role="status" className={styles.annonce}>
        {derniereAlerte
          ? `Dernière alerte à ${heure(derniereAlerte.heure)} : socle n° ${numeroDe(derniereAlerte.socle)}, ${nomDe(derniereAlerte.socle)}.`
          : "Aucune alerte depuis l'ouverture de la salle de contrôle."}
      </p>

      <div className={styles.tableauBord}>
        <ul className={styles.cartes}>
          {parcours.map((o) => (
            <li key={o.id}>
              {reseau ? <Carte oeuvre={o} socle={reseau.socles[o.id]} /> : <CarteVide oeuvre={o} />}
            </li>
          ))}
        </ul>

        <aside className={styles.cote} aria-labelledby="titre-journal">
          <h2 id="titre-journal">Journal</h2>
          {!reseau || reseau.journal.length === 0 ? (
            <p className="doux">Rien à signaler. Provoquez un incident pour voir les socles réagir.</p>
          ) : (
            <ol className={styles.journal}>
              {reseau.journal.map((j) => (
                <li key={j.n} data-type={j.type}>
                  <time dateTime={new Date(j.heure).toISOString()}>{heure(j.heure)}</time>
                  <span>
                    <Link href={`/capteur?oeuvre=${j.socle}`}>n° {numeroDe(j.socle)}</Link> · {texteEvenement(j)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </aside>
      </div>
    </div>
  );
}

const Carte = memo(function Carte({ oeuvre, socle }: { oeuvre: Oeuvre; socle: Socle }) {
  const e = etatDe(socle);
  const valeur = dernier(socle).stabilite;
  const prevision = prevoir(socle);
  const flou = Math.round(Math.max(0, 85 - valeur) * 0.5) / 2;
  return (
    <Link
      href={`/capteur?oeuvre=${oeuvre.id}`}
      className={styles.carte}
      data-etat={e}
      style={{ "--lumiere": salleDe(oeuvre).lumiere } as React.CSSProperties}
    >
      <span className={styles.vignette}>
        <Image
          src={oeuvre.image}
          alt=""
          fill
          sizes="160px"
          style={{ filter: flou ? `blur(${flou}px) saturate(${Math.max(0.2, 1 - flou / 10)})` : undefined }}
        />
        {e === "efface" && <span className={styles.mini}>Vitrine fermée</span>}
      </span>
      <span className={styles.carteTexte}>
        <span className="doux petit">
          n° {numeroDe(oeuvre.id)} · {salleDe(oeuvre).nom}
        </span>
        <span className={styles.carteNom}>{oeuvre.nom}</span>
        <span className={styles.carteValeur}>{valeur} %</span>
        <Pastille etat={e} />
        <Etincelle valeurs={socle.historique.map((p) => p.stabilite)} min={0} max={100} />
        <span className="doux petit">
          {socle.cause ? `Incident : ${CAUSES[socle.cause].nom.toLowerCase()}` : "Aucun incident"}
          {prevision?.sens === "baisse" && ` · seuil dans ${prevision.dans} s`}
        </span>
      </span>
    </Link>
  );
});

function CarteVide({ oeuvre }: { oeuvre: Oeuvre }) {
  return (
    <span className={styles.carte}>
      <span className={styles.carteTexte}>
        <span className="doux petit">n° {numeroDe(oeuvre.id)}</span>
        <span className={styles.carteNom}>{oeuvre.nom}</span>
        <span className="doux">Mesure en cours…</span>
      </span>
    </span>
  );
}
