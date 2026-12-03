"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Couloir as Moteur } from "@/lib/couloir3d";
import { libelleStatut, parcours, salleDe, salles } from "@/lib/salles";
import { sauverSouvenir, souvenirsSauves, useSouvenirs } from "@/lib/souvenirs";
import styles from "./Couloir.module.css";

const N = parcours.length;

const sallesOuvertes = salles
  .map((s) => ({ ...s, debut: parcours.findIndex((o) => o.salle === s.id) + 1 }))
  .filter((s) => s.debut > 0);

export default function Couloir() {
  const zone = useRef<HTMLDivElement>(null);
  const moteur = useRef<Moteur | null>(null);
  const [arret, setArret] = useState(0);
  const [etat, setEtat] = useState<"charge" | "pret" | "sans3d">("charge");
  const sauves = useSouvenirs();

  useEffect(() => {
    let parti = false;
    const viser = () => parcours.findIndex((o) => `#${o.id}` === location.hash) + 1;
    const surAncre = () => {
      if (viser() > 0) moteur.current?.aller(viser());
    };
    addEventListener("hashchange", surAncre);
    import("@/lib/couloir3d")
      .then(async ({ ouvrirCouloir }) => {
        if (parti || !zone.current) return;
        const m = await ouvrirCouloir({
          zone: zone.current,
          pieces: parcours.map((oeuvre, i) => ({
            oeuvre,
            lumiere: salleDe(oeuvre).lumiere,
            mot: parcours[i - 1]?.salle === oeuvre.salle ? null : salleDe(oeuvre).nom,
          })),
          sauves: souvenirsSauves(),
          depart: viser(),
          surArret: setArret,
        });
        if (parti) return m.detruire();
        moteur.current = m;
        setEtat("pret");
      })
      .catch(() => {
        if (!parti) setEtat("sans3d");
      });
    return () => {
      parti = true;
      removeEventListener("hashchange", surAncre);
      moteur.current?.detruire();
      moteur.current = null;
    };
  }, []);

  const aller = (i: number) => moteur.current?.aller(i);
  const oeuvre = arret >= 1 && arret <= N ? parcours[arret - 1] : null;
  const sauve = !!oeuvre && sauves.includes(oeuvre.id);
  const total = parcours.filter((o) => sauves.includes(o.id)).length;
  const reste = N - total;

  if (etat === "sans3d") {
    return (
      <main>
        <h1>La visite</h1>
        <p>Cet appareil ne peut pas afficher le couloir en 3D. Toutes les œuvres sont dans les salles.</p>
        <p>
          <Link className="plein" href="/salles">
            Voir les salles
          </Link>
        </p>
      </main>
    );
  }

  return (
    <main className={styles.couloir} style={{ height: `${(N + 2) * 130}vh` }}>
      <div ref={zone} className={styles.scene} data-pret={etat === "pret"} />

      {arret === 0 && (
        <section className={`${styles.couche} ${styles.titre}`}>
          <h1>Se souvenir de 2046</h1>
          <p>Le musée est plongé dans le noir. Avancez : chaque œuvre s&apos;éclaire à votre passage.</p>
          <p className="actions">
            <button className="plein" aria-disabled={etat !== "pret"} onClick={() => aller(1)}>
              {etat === "pret" ? "Commencer la visite" : "Ouverture du musée"}
            </button>
            <Link href="/salles">Visiter sans la 3D</Link>
          </p>
        </section>
      )}

      <div aria-live="polite">
        {oeuvre && (
          <article className={`${styles.couche} ${styles.cartel}`} data-cote={arret % 2 ? "droite" : "gauche"}>
            <p className="annee">{oeuvre.annee}</p>
            <h2>{oeuvre.nom}</h2>
            <p className="doux">{libelleStatut(oeuvre)}</p>
            <p>{sauve ? oeuvre.description : oeuvre.resume}</p>
            <p className="actions">
              <button
                className="plein"
                aria-disabled={sauve}
                onClick={() => {
                  sauverSouvenir(oeuvre.id);
                  moteur.current?.sauver(oeuvre.id);
                }}
              >
                {sauve ? "Souvenir sauvé" : "Sauver ce souvenir"}
              </button>
              <Link href={`/oeuvres/${oeuvre.id}`}>Voir la fiche</Link>
            </p>
            <p className={`doux ${styles.credit}`}>{oeuvre.credit}</p>
          </article>
        )}
      </div>

      {arret > N && (
        <section className={`${styles.couche} ${styles.titre}`}>
          <h2>À vous d&apos;écrire la suite</h2>
          <p>
            {reste === 0
              ? "Tous les souvenirs sont sauvés."
              : `Il reste ${reste} souvenir${reste > 1 ? "s" : ""} dans le noir.`}
          </p>
          <p className="actions">
            <button className="plein" onClick={() => aller(1)}>
              Refaire la visite
            </button>
            <Link href="/">Retour à l&apos;accueil</Link>
          </p>
        </section>
      )}

      {arret > 0 && (
        <div className={styles.pied}>
          <p>
            {total} sur {N} souvenirs sauvés
          </p>
          <nav aria-label="Salles du couloir">
            {sallesOuvertes.map((s) => (
              <button key={s.id} aria-current={oeuvre?.salle === s.id ? "step" : undefined} onClick={() => aller(s.debut)}>
                {s.nom}
              </button>
            ))}
          </nav>
          <div>
            <button onClick={() => aller((moteur.current?.arret() ?? 0) - 1)}>Reculer</button>
            <button disabled={arret > N} onClick={() => aller((moteur.current?.arret() ?? 0) + 1)}>
              Avancer
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
