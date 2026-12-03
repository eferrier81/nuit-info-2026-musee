"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import CourbeStabilite from "@/components/CourbeStabilite";
import styles from "@/components/MemoSocle.module.css";
import { approcher, CAPTEURS, decalageDe, DUREE, etat, point, SEUIL, type Etat, type Point } from "@/lib/capteur";
import type { Oeuvre } from "@/lib/oeuvres";

const EXCES_MAX = 12; // °C ajoutés quand on simule un dépassement.

const MESSAGES: Record<Etat, { titre: string; texte: string; icone: string }> = {
  stable: { titre: "Stable", texte: "Tout va bien : le souvenir reste net.", icone: "✓" },
  fragile: { titre: "Fragile", texte: "À surveiller : l'air change autour de l'œuvre.", icone: "!" },
  efface: {
    titre: "En train de s'effacer",
    texte: "Alerte : ce souvenir s'efface ! La vitrine se ferme et la garde est prévenue.",
    icone: "✕",
  },
};

export default function MemoSocle({ oeuvre, numero }: { oeuvre: Oeuvre; numero: number }) {
  const [historique, setHistorique] = useState<Point[]>([]);
  const [surchauffe, setSurchauffe] = useState(false);
  const surchauffeRef = useRef(false);

  useEffect(() => {
    const decalage = decalageDe(oeuvre.id);
    let t = 0;
    let exces = 0;

    const tick = () => {
      t += 1;
      exces = approcher(exces, surchauffeRef.current ? EXCES_MAX : 0);
      const instant = t;
      const ecart = exces;
      setHistorique((h) =>
        h.length === 0
          ? // Le socle mesurait déjà avant notre arrivée : on remplit la minute passée.
            Array.from({ length: DUREE }, (_, i) => point(instant - DUREE + 1 + i, decalage, 0))
          : [...h.slice(-(DUREE - 1)), point(instant, decalage, ecart)],
      );
    };

    const premier = setTimeout(tick, 0);
    const horloge = setInterval(tick, 1000);
    return () => {
      clearTimeout(premier);
      clearInterval(horloge);
    };
  }, [oeuvre.id]);

  const basculer = () => {
    surchauffeRef.current = !surchauffe;
    setSurchauffe(!surchauffe);
  };

  const dernier = historique.at(-1);
  const valeur = dernier?.stabilite ?? null;
  const e: Etat = valeur === null ? "stable" : etat(valeur);
  const ferme = e === "efface";
  // Plus le souvenir est instable, plus l'image devient floue et terne.
  const flou = valeur === null ? 0 : Math.max(0, 85 - valeur) * 0.35;

  return (
    <section className={styles.socle} data-etat={e} aria-labelledby="titre-socle">
      <div className={styles.vitrine}>
        <div className={styles.cadre}>
          <Image
            src={oeuvre.image}
            alt={oeuvre.imageAlt}
            fill
            sizes="(max-width: 820px) 90vw, 640px"
            preload
            style={{ filter: `blur(${flou}px) saturate(${Math.max(0.2, 1 - flou / 12)})` }}
          />
          <div className={styles.verre} aria-hidden="true" />
          <div className={styles.volet} aria-hidden={!ferme}>
            <span>Vitrine fermée</span>
            <span className="petit">Le socle protège le souvenir en attendant la garde.</span>
          </div>
        </div>
        <div className={styles.base}>
          <span className={styles.led} aria-hidden="true" />
          <span>MémoSocle n° {String(numero).padStart(2, "0")}</span>
          <span className="doux petit">capteurs actifs</span>
        </div>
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

        <p className={styles.pastille}>
          <span className={styles.icone} aria-hidden="true">
            {MESSAGES[e].icone}
          </span>
          {valeur === null ? "Mesure en cours" : MESSAGES[e].titre}
        </p>
        <p role="status" className={styles.message}>
          {valeur === null ? "Mesure en cours…" : MESSAGES[e].texte}
        </p>

        <ul className={styles.mesures}>
          {CAPTEURS.map((c) => (
            <li key={c.cle}>
              <span className="doux petit">{c.nom}</span>
              <span className={styles.chiffre}>
                {dernier ? dernier.mesure[c.cle].toFixed(c.decimales).replace(".", ",") : "…"}
                <small> {c.unite}</small>
              </span>
              <Etincelle valeurs={historique.map((p) => p.mesure[c.cle])} />
              <span className="doux petit">{c.cible}</span>
            </li>
          ))}
        </ul>

        <button className={surchauffe ? "plein" : undefined} onClick={basculer} aria-pressed={surchauffe}>
          {surchauffe ? "Revenir à la normale" : "Simuler un dépassement"}
        </button>
        <p className="doux petit">
          Le bouton simule une panne de climatisation : la salle chauffe de {EXCES_MAX} °C et l&apos;air sèche.
        </p>
      </div>

      <div className={styles.courbe}>
        <h2>La dernière minute</h2>
        <CourbeStabilite points={historique} seuil={SEUIL} />
      </div>
    </section>
  );
}

// Une petite courbe sans axes, pour voir d'un coup d'œil si une mesure bouge.
function Etincelle({ valeurs }: { valeurs: number[] }) {
  if (valeurs.length < 2) return <svg className={styles.etincelle} aria-hidden="true" />;
  const min = Math.min(...valeurs);
  const max = Math.max(...valeurs);
  const ecart = Math.max(max - min, 1);
  const pts = valeurs
    .map((v, i) => `${((i / (DUREE - 1)) * 100).toFixed(1)},${(28 - ((v - min) / ecart) * 24).toFixed(1)}`)
    .join(" ");
  return (
    <svg className={styles.etincelle} viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
