import type { Metadata } from "next";
import Link from "next/link";
import GuideVocal from "@/components/GuideVocal";
import Tableau from "@/components/Tableau";
import { decoderRecit, recitComplet } from "@/lib/recit";
import { libelleStatut, salleDe } from "@/lib/salles";
import { minutesPour, nettoyerTitre, resoudreVisite } from "@/lib/visite";
import styles from "./visite.module.css";

export const metadata: Metadata = { title: "Votre visite" };

// Page ouverte par le lien que renvoie l'outil MCP composer_visite.
export default async function Visite({ searchParams }: PageProps<"/visite">) {
  const params = await searchParams;
  const brut = typeof params.oeuvres === "string" ? params.oeuvres : "";
  const titre = nettoyerTitre(typeof params.titre === "string" ? params.titre : undefined);
  const visite = resoudreVisite(brut.split(","));
  const ia = decoderRecit(typeof params.recit === "string" ? params.recit : undefined);

  if (visite.oeuvres.length === 0) {
    return (
      <main>
        <h1>Visite introuvable</h1>
        <p className="doux">
          Ce lien ne contient aucune œuvre du musée. Demandez à votre IA de composer une nouvelle visite.
        </p>
        <p>
          <Link href="/salles">Voir les salles</Link>
        </p>
      </main>
    );
  }

  const recit = recitComplet(visite.oeuvres, titre ?? "votre visite", visite.minutes, ia);
  const ids = visite.oeuvres.map((o) => o.id);

  return (
    <main>
      <p className="doux petit">{ia ? "Visite racontée par votre IA" : "Parcours préparé par votre IA"}</p>
      <h1>{titre ?? "Votre visite"}</h1>
      <p className="doux">
        {visite.oeuvres.length} œuvre{visite.oeuvres.length > 1 ? "s" : ""}, environ {visite.minutes} minutes.
      </p>

      <GuideVocal recit={recit} ids={ids} />

      <p>
        <Link href={`/couloir#${ids[0]}`}>Continuer la visite dans le couloir 3D →</Link>
      </p>

      <ol className={styles.etapes}>
        {visite.oeuvres.map((o, i) => {
          const salle = salleDe(o);
          return (
            <li
              key={o.id}
              id={`etape-${o.id}`}
              className={styles.etape}
              style={{ "--lumiere": salle.lumiere } as React.CSSProperties}
            >
              <Link href={`/oeuvres/${o.id}`} className={styles.lien}>
                <Tableau oeuvre={o} sizes="(max-width: 820px) 90vw, 420px" decoratif />
                <span className={styles.texte}>
                  <span className="doux petit">
                    Étape {i + 1} · salle {salle.nom} · {minutesPour(o)} min
                  </span>
                  <span className="nom">
                    {o.nom} ({o.annee})
                  </span>
                  <span>{o.resume}</span>
                  <span className="doux petit">{libelleStatut(o)}</span>
                </span>
              </Link>
              {ia?.etapes[i] && <p className={styles.motGuide}>« {ia.etapes[i]} »</p>}
            </li>
          );
        })}
      </ol>

      {visite.inconnus.length > 0 && (
        <p className="doux petit">Œuvres ignorées car inconnues : {visite.inconnus.join(", ")}</p>
      )}

      {ia?.fin && <p className={styles.motGuide}>{ia.fin}</p>}

      <p>
        <Link href="/livre-dor">Lire le livre d&apos;or</Link>
      </p>
    </main>
  );
}
