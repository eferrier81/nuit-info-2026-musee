"use client";

import { useState } from "react";
import { recompenserLecture, useEtatCasino } from "@/lib/casino/etat";
import styles from "./casino.module.css";

/**
 * Bouton « J'ai lu cette œuvre » : 1 jeton la première fois.
 * À poser sur n'importe quelle page d'œuvre du musée : <RecompenseLecture oeuvreId="..." />
 */
export default function RecompenseLecture({
  oeuvreId,
  surGain,
}: {
  oeuvreId: string;
  surGain?: () => void;
}) {
  const { oeuvresLues, jetons } = useEtatCasino();
  const [message, setMessage] = useState("");
  const dejaLue = oeuvresLues.includes(oeuvreId);

  return (
    <>
      <button
        type="button"
        className={styles.boutonOr}
        disabled={dejaLue}
        onClick={() => {
          if (recompenserLecture(oeuvreId)) {
            setMessage(`+1 jeton ! Tu en as maintenant ${jetons + 1}.`);
            surGain?.();
          }
        }}
      >
        {dejaLue ? "Œuvre lue ✓" : "J'ai lu cette œuvre (+1 jeton)"}
      </button>
      <span role="status" className={styles.visuellementCache}>
        {message}
      </span>
    </>
  );
}
