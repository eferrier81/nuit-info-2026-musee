"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Couloir as Moteur } from "@/lib/couloir3d";
import { libelleStatut, oeuvresDeSalle, parcours, salles } from "@/lib/salles";
import { sauverSouvenir, souvenirsSauves, useSouvenirs } from "@/lib/souvenirs";
import { ACCUEIL, etapeDe, etapes, PUPITRES } from "@/lib/visite3d";
import styles from "./Couloir.module.css";

const N = parcours.length;

const FIN = etapes.length - 1;

const sallesOuvertes = salles.map((s) => ({ ...s, debut: etapeDe(s.id) }));

const lieux = [
  { id: "hall" as const, nom: "Entrée", mur: "Le musée", lumiere: "#ffe6c2", titre: ACCUEIL.titre, texte: `${ACCUEIL.texte} ${ACCUEIL.note}` },
  ...salles.map((s) => ({ id: s.id, nom: s.nom, mur: s.nom, lumiere: s.lumiere, titre: `Salle ${s.nom}`, texte: `${s.phrase} ${PUPITRES[s.id]}` })),
];

export default function Couloir() {
  const zone = useRef<HTMLDivElement>(null);
  const moteur = useRef<Moteur | null>(null);
  const [arret, setArret] = useState(0);
  const [etat, setEtat] = useState<"charge" | "pret" | "sans3d">("charge");
  const sauves = useSouvenirs();

  useEffect(() => {
    let parti = false;
    const viser = () => Math.max(0, etapeDe(decodeURIComponent(location.hash)));
    const surAncre = () => {
      if (viser() > 0) moteur.current?.aller(viser());
    };
    addEventListener("hashchange", surAncre);
    import("@/lib/couloir3d")
      .then(async ({ ouvrirCouloir }) => {
        if (parti || !zone.current) return;
        const m = await ouvrirCouloir({
          zone: zone.current,
          etapes,
          lieux,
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
  const etape = etapes[arret];
  const oeuvre = etape.type === "oeuvre" ? etape.oeuvre : null;
  const idSalle = etape.type === "salle" ? etape.salle : oeuvre?.salle;
  const salle = etape.type === "salle" ? salles.find((s) => s.id === etape.salle)! : null;
  // Comme sur les murs : œuvre à gauche, à droite, puis au fond.
  const cote = oeuvre && oeuvresDeSalle(oeuvre.salle).indexOf(oeuvre) === 1 ? "gauche" : "droite";
  const sauve = !!oeuvre && sauves.includes(oeuvre.id);
  const total = parcours.filter((o) => sauves.includes(o.id)).length;
  const reste = N - total;

  if (etat === "sans3d") {
    return (
      <main>
        <h1>La visite</h1>
        <p>Cet appareil ne peut pas afficher la visite en 3D. Toutes les œuvres sont dans les salles.</p>
        <p>
          <Link className="plein" href="/salles">
            Voir les salles
          </Link>
        </p>
      </main>
    );
  }

  return (
    <main className={styles.couloir} style={{ height: `${(FIN + 1) * 110}vh` }}>
      <div ref={zone} className={styles.scene} data-pret={etat === "pret"} />

      {arret === 0 && (
        <section className={`${styles.couche} ${styles.titre}`}>
          <h1>Se souvenir de 2046</h1>
          <p>Le musée est plongé dans le noir. Avancez : chaque salle s&apos;éclaire à votre passage.</p>
          <p className="actions">
            <button className="plein" aria-disabled={etat !== "pret"} onClick={() => aller(1)}>
              {etat === "pret" ? "Commencer la visite" : "Ouverture du musée"}
            </button>
            <Link href="/salles">Visiter sans la 3D</Link>
          </p>
        </section>
      )}

      <div aria-live="polite">
        {etape.type === "pupitre" && (
          <article className={`${styles.couche} ${styles.cartel} ${styles.pupitre}`} data-cote="gauche">
            <h2>{ACCUEIL.titre}</h2>
            <p>{ACCUEIL.texte}</p>
            <p className="doux">{ACCUEIL.note}</p>
            <p className="actions">
              <button className="plein" onClick={() => aller(arret + 1)}>
                Entrer dans la première salle
              </button>
            </p>
          </article>
        )}
        {salle && (
          <article className={`${styles.couche} ${styles.cartel} ${styles.pupitre}`} data-cote="gauche">
            <p className="doux">Salle</p>
            <h2 className={styles.nomSalle}>{salle.nom}</h2>
            <p>{salle.phrase}</p>
            <p className="doux">{PUPITRES[salle.id]}</p>
          </article>
        )}
        {oeuvre && (
          <article className={`${styles.couche} ${styles.cartel}`} data-cote={cote}>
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

      {arret === FIN && (
        <section className={`${styles.couche} ${styles.titre}`}>
          <h2>À vous d&apos;écrire la suite</h2>
          <p>
            {reste === 0
              ? "Tous les souvenirs sont sauvés."
              : `Il reste ${reste} souvenir${reste > 1 ? "s" : ""} dans le noir.`}
          </p>
          <p className="actions">
            <button className="plein" onClick={() => aller(0)}>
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
          <nav aria-label="Salles du musée">
            {sallesOuvertes.map((s) => (
              <button key={s.id} aria-current={idSalle === s.id ? "step" : undefined} onClick={() => aller(s.debut)}>
                {s.nom}
              </button>
            ))}
          </nav>
          <div>
            <button onClick={() => aller((moteur.current?.arret() ?? 0) - 1)}>Reculer</button>
            <button disabled={arret === FIN} onClick={() => aller((moteur.current?.arret() ?? 0) + 1)}>
              Avancer
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
