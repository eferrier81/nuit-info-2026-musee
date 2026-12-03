"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import type { Oeuvre } from "@/lib/oeuvres";
import RecompenseLecture from "./RecompenseLecture";
import styles from "./casino.module.css";

export const NOMS_SALLES: Record<Oeuvre["salle"], string> = {
  sante: "Santé",
  planete: "Planète",
  espace: "Espace",
  quotidien: "Quotidien",
  ensemble: "Ensemble",
};

/** Fiche d'une œuvre dans une boîte de dialogue accessible (Échap pour fermer). */
export default function FicheOeuvre({
  oeuvre,
  onFermer,
  surGain,
}: {
  oeuvre: Oeuvre | null;
  onFermer: () => void;
  surGain?: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogue = ref.current;
    if (oeuvre && dialogue && !dialogue.open) dialogue.showModal();
  }, [oeuvre]);

  if (!oeuvre) return null;

  return (
    <dialog
      ref={ref}
      className={styles.fiche}
      aria-labelledby="fiche-titre"
      onClose={onFermer}
    >
      <div className={styles.ficheImage}>
        <Image src={oeuvre.image} alt={oeuvre.imageAlt} fill sizes="(max-width: 700px) 92vw, 640px" />
      </div>
      <div className={styles.ficheContenu}>
        <h2 id="fiche-titre">{oeuvre.nom}</h2>
        <p>
          <strong>
            {oeuvre.annee} · Salle {NOMS_SALLES[oeuvre.salle]} ·{" "}
            {oeuvre.statut === "reel" ? "Réussite réelle" : "Œuvre imaginée"}
          </strong>
        </p>
        <p>{oeuvre.description}</p>
        <p className={styles.note}>
          {oeuvre.credit}
          {oeuvre.source && (
            <>
              {" · "}
              <a href={oeuvre.source} target="_blank" rel="noreferrer">
                Source (nouvel onglet)
              </a>
            </>
          )}
        </p>
        <div className={styles.ficheActions}>
          <RecompenseLecture oeuvreId={oeuvre.id} surGain={surGain} />
          <button type="button" className={styles.bouton} onClick={() => ref.current?.close()}>
            Fermer
          </button>
        </div>
      </div>
    </dialog>
  );
}
