"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { parler, taire, voixDisponible } from "@/lib/voix";
import type { Recit } from "@/lib/recit";
import styles from "@/app/visite/visite.module.css";

type Props = { recit: Recit; ids: string[] };

// -1 : intro, 0..n-1 : étapes, n : fin.
export default function GuideVocal({ recit, ids }: Props) {
  const disponible = useSyncExternalStore(
    () => () => {},
    voixDisponible,
    () => false,
  );
  const [position, setPosition] = useState<number | null>(null);
  const couper = useRef<() => void>(() => {});

  // Éclaire l'étape lue et la fait venir à l'écran.
  useEffect(() => {
    for (const id of ids) document.getElementById(`etape-${id}`)?.removeAttribute("data-actif");
    if (position === null || position < 0 || position >= ids.length) return;
    const el = document.getElementById(`etape-${ids[position]}`);
    if (!el) return;
    el.setAttribute("data-actif", "true");
    const doux = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: doux ? "smooth" : "auto", block: "center" });
  }, [position, ids]);

  // Lit le texte de la position, puis passe à la suivante.
  useEffect(() => {
    if (position === null) return;
    const texte = position < 0 ? recit.intro : position < ids.length ? recit.etapes[position] : recit.fin;
    couper.current = parler(texte, () => setPosition((p) => (p === null || p >= ids.length ? null : p + 1)));
    return () => couper.current();
  }, [position, recit, ids.length]);

  useEffect(() => () => taire(), []);

  const enCours = position !== null;
  const lu = position === null ? "" : position < 0 ? recit.intro : position < ids.length ? recit.etapes[position] : recit.fin;

  return (
    <section className={styles.guide} aria-label="Guide vocal">
      {disponible ? (
        <p className={styles.commandes}>
          {!enCours ? (
            <button type="button" className="plein" onClick={() => setPosition(-1)}>
              ▶ Mode guide : écouter la visite
            </button>
          ) : (
            <>
              <button type="button" onClick={() => setPosition(null)}>
                ■ Arrêter
              </button>
              <button
                type="button"
                onClick={() => setPosition((p) => (p === null || p >= ids.length ? null : p + 1))}
              >
                Étape suivante →
              </button>
            </>
          )}
        </p>
      ) : (
        <p className="doux petit">Votre navigateur ne sait pas lire à voix haute : le récit est écrit ci-dessous.</p>
      )}
      <p aria-live="polite" className={styles.sousTitre}>
        {enCours ? lu : recit.intro}
      </p>
    </section>
  );
}
