"use client";

import Link from "next/link";
import { useState } from "react";
import { oeuvres, type Oeuvre } from "@/lib/oeuvres";
import styles from "./casino.module.css";

/** Page perdue ? On fait tourner la roulette et elle choisit une œuvre au hasard. */

const PART = 360 / oeuvres.length;
/** Rouge et noir en alternance ; une case verte, comme le zéro, si le nombre est impair. */
function couleur(i: number): string {
  if (oeuvres.length % 2 === 1 && i === oeuvres.length - 1) return "#0b5d3b";
  return i % 2 === 0 ? "#b3122e" : "#1b1b1b";
}
const FOND = `conic-gradient(${oeuvres
  .map((_, i) => `${couleur(i)} ${i * PART}deg ${(i + 1) * PART}deg`)
  .join(", ")})`;

export default function Roulette404() {
  const [angle, setAngle] = useState(0);
  const [gagnante, setGagnante] = useState<Oeuvre | null>(null);
  const [tourne, setTourne] = useState(false);

  function lancer() {
    const index = Math.floor(Math.random() * oeuvres.length);
    // La flèche est en haut : on aligne le milieu de la case choisie sur 0°.
    const cible = 360 - (index * PART + PART / 2);
    const nouvelAngle = angle - (angle % 360) + 360 * 5 + cible;
    setAngle(nouvelAngle);
    setGagnante(null);
    setTourne(true);
    const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(
      () => {
        setGagnante(oeuvres[index]);
        setTourne(false);
      },
      reduit ? 0 : 4000,
    );
  }

  return (
    <section className={`${styles.table} ${styles.centre}`} aria-labelledby="titre-404">
      <h1 id="titre-404" className={styles.titre}>
        404 : rien ne va plus !
      </h1>
      <p>Cette page n&apos;existe pas. Mais au casino du musée, on ne repart jamais les mains vides.</p>
      <div className={styles.roulette}>
        <div className={styles.fleche} aria-hidden="true" />
        <div
          className={styles.roue}
          style={{ background: FOND, transform: `rotate(${angle}deg)` }}
          aria-hidden="true"
        />
      </div>
      <button type="button" className={styles.boutonOr} onClick={lancer} disabled={tourne}>
        {tourne ? "Les jeux sont faits…" : "Faire tourner la roulette"}
      </button>
      <p aria-live="polite">
        {gagnante && (
          <>
            La bille s&apos;arrête sur <strong>« {gagnante.nom} »</strong> !{" "}
            <Link className={styles.lien} href={`/cartes?oeuvre=${gagnante.id}`}>
              Découvrir cette œuvre et gagner un jeton
            </Link>
          </>
        )}
      </p>
      <p>
        <Link className={styles.lien} href="/">
          Retour à l&apos;accueil
        </Link>
      </p>
    </section>
  );
}
