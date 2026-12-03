"use client";
import { useEffect, useRef, useState } from "react";
import styles from "@/components/MemoSocle.module.css";
import { DUREE, type Point } from "@/lib/capteur";

// Dessin en pixels réels : la largeur suit l'écran, le texte garde sa taille.
const H = 260;
const G = 44; // marge gauche, pour les graduations
const D = 12;
const HAUT = 14;
const BAS = 30;

const y = (v: number) => HAUT + (1 - v / 100) * (H - HAUT - BAS);
const virgule = (n: number, d = 1) => n.toFixed(d).replace(".", ",");

export default function CourbeStabilite({ points, seuil }: { points: Point[]; seuil: number }) {
  const [survol, setSurvol] = useState<number | null>(null);
  const [L, setL] = useState(900);
  const boite = useRef<HTMLDivElement>(null);
  const pret = points.length > 0;

  useEffect(() => {
    const el = boite.current;
    if (!el) return;
    const obs = new ResizeObserver(([e]) => setL(Math.max(280, Math.round(e.contentRect.width))));
    obs.observe(el);
    return () => obs.disconnect();
  }, [pret]);

  const x = (i: number) => G + (i / (DUREE - 1)) * (L - G - D);

  if (!pret) {
    return <p className="doux">Mesure en cours…</p>;
  }

  // Les points sont calés à droite : le dernier est toujours « maintenant ».
  const debut = DUREE - points.length;
  const trace = points.map((p, i) => `${x(debut + i).toFixed(1)},${y(p.stabilite).toFixed(1)}`).join(" ");
  const actuel = points.at(-1)!.stabilite;
  const minimum = Math.min(...points.map((p) => p.stabilite));
  const sousSeuil = points.filter((p) => p.stabilite < seuil).length;

  const index = survol === null ? null : Math.min(Math.max(survol - debut, 0), points.length - 1);
  const choisi = index === null ? null : points[index];

  const viser = (clientX: number, rect: DOMRect) => {
    const vx = ((clientX - rect.left) / rect.width) * L;
    const i = Math.round(((vx - G) / (L - G - D)) * (DUREE - 1));
    setSurvol(Math.min(Math.max(i, debut), DUREE - 1));
  };

  const clavier = (ev: React.KeyboardEvent) => {
    const actuelIndex = survol ?? DUREE - 1;
    if (ev.key === "ArrowLeft") setSurvol(Math.max(debut, actuelIndex - 1));
    else if (ev.key === "ArrowRight") setSurvol(Math.min(DUREE - 1, actuelIndex + 1));
    else if (ev.key === "Escape") setSurvol(null);
    else return;
    ev.preventDefault();
  };

  return (
    <figure className={styles.figure}>
      <div className={styles.zone} ref={boite}>
        <svg
          viewBox={`0 0 ${L} ${H}`}
          width={L}
          height={H}
          role="img"
          tabIndex={0}
          aria-label={`Stabilité sur les ${DUREE} dernières secondes : ${actuel} % maintenant, minimum ${minimum} %, seuil d'alerte ${seuil} %. Flèches gauche et droite pour lire chaque seconde.`}
          onPointerMove={(ev) => viser(ev.clientX, ev.currentTarget.getBoundingClientRect())}
          onPointerLeave={() => setSurvol(null)}
          onKeyDown={clavier}
          onBlur={() => setSurvol(null)}
        >
          {/* Zone où le souvenir s'efface */}
          <rect x={G} y={y(seuil)} width={L - G - D} height={y(0) - y(seuil)} className={styles.zoneAlerte} />

          {[0, 50, 100].map((v) => (
            <g key={v}>
              <line x1={G} x2={L - D} y1={y(v)} y2={y(v)} className={v === 0 ? styles.axe : styles.grille} />
              <text x={G - 8} y={y(v) + 5} textAnchor="end" className={styles.graduation}>
                {v}
              </text>
            </g>
          ))}

          <line x1={G} x2={L - D} y1={y(seuil)} y2={y(seuil)} className={styles.seuil} />
          <text x={G + 6} y={y(seuil) + 18} className={styles.graduation}>
            seuil {seuil} %
          </text>

          <text x={G} y={H - 6} className={styles.graduation}>
            −{DUREE} s
          </text>
          <text x={L - D} y={H - 6} textAnchor="end" className={styles.graduation}>
            maintenant
          </text>

          <polyline points={trace} className={styles.trace} />
          <circle cx={x(DUREE - 1)} cy={y(actuel)} r={5} className={styles.point} />

          {choisi && index !== null && (
            <g>
              <line x1={x(debut + index)} x2={x(debut + index)} y1={HAUT} y2={y(0)} className={styles.viseur} />
              <circle cx={x(debut + index)} cy={y(choisi.stabilite)} r={5} className={styles.point} />
            </g>
          )}
        </svg>

        {choisi && index !== null && (
          <div
            className={styles.bulle}
            style={{ left: `${(x(debut + index) / L) * 100}%` }}
            data-droite={index > points.length / 2}
          >
            <strong>
              {index === points.length - 1 ? "Maintenant" : `Il y a ${points.length - 1 - index} s`} :{" "}
              {choisi.stabilite} %
            </strong>
            <span>
              {virgule(choisi.mesure.temperature)} °C · {virgule(choisi.mesure.humidite, 0)} % ·{" "}
              {virgule(choisi.mesure.lumiere, 0)} lux
            </span>
          </div>
        )}
      </div>

      <figcaption className="doux petit">
        {sousSeuil === 0
          ? "Le souvenir est resté au-dessus du seuil toute la minute."
          : `Sous le seuil pendant ${sousSeuil} s sur la dernière minute.`}
      </figcaption>

      <details className={styles.tableau}>
        <summary>Voir les mesures en tableau</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Moment</th>
              <th scope="col">Stabilité</th>
              <th scope="col">Température</th>
              <th scope="col">Humidité</th>
              <th scope="col">Lumière</th>
            </tr>
          </thead>
          <tbody>
            {points
              .map((p, i) => ({ p, il: points.length - 1 - i }))
              .filter(({ il }) => il % 10 === 0)
              .map(({ p, il }) => (
                <tr key={p.t}>
                  <td>{il === 0 ? "Maintenant" : `−${il} s`}</td>
                  <td>{p.stabilite} %</td>
                  <td>{virgule(p.mesure.temperature)} °C</td>
                  <td>{virgule(p.mesure.humidite, 0)} %</td>
                  <td>{virgule(p.mesure.lumiere, 0)} lux</td>
                </tr>
              ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
