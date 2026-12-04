"use client";
import Link from "next/link";
import { useState } from "react";
import { MISSIONS, useRestauration } from "@/lib/mission";
import styles from "./Mission.module.css";

export default function PanneauMission({ total }: { total: number }) {
  const { pourcent, souvenirs, missions } = useRestauration(total);
  const [nom, setNom] = useState("");
  const fait = (id: string) => missions.includes(id as (typeof missions)[number]);

  return (
    <>
      <p className={styles.grande} role="status">
        <strong>{pourcent} %</strong> du musée restauré
      </p>
      <span className={`${styles.barre} ${styles.barreGrande}`} aria-hidden="true">
        <span style={{ width: `${pourcent}%` }} />
      </span>

      <h2>Les souvenirs (50 %)</h2>
      <p>
        {souvenirs} sur {total} souvenirs sauvés. Arrêtez-vous devant chaque œuvre et sauvez-la.{" "}
        <Link href="/couloir">Entrer dans le couloir</Link>
      </p>

      <h2>Les quatre missions (50 %)</h2>
      <ul className={styles.missions}>
        {MISSIONS.map((m) => (
          <li key={m.id} data-fait={fait(m.id)}>
            <span aria-hidden="true">{fait(m.id) ? "✓" : "○"}</span>
            <span>
              <Link href={m.href}>{m.titre}</Link>{" "}
              <span className="doux petit">
                · défi {m.defi}
                {fait(m.id) ? " · accompli" : ""}
              </span>
              <br />
              <span className="doux petit">{m.aide}</span>
            </span>
          </li>
        ))}
      </ul>

      {pourcent >= 100 ? (
        <section className={styles.certificat} aria-labelledby="titre-certificat">
          <h2 id="titre-certificat">Certificat de gardien·ne du musée</h2>
          <label htmlFor="nom-gardien">Votre nom</label>
          <input id="nom-gardien" value={nom} maxLength={40} onChange={(e) => setNom(e.target.value)} />
          <p className={styles.certificatTexte}>
            {nom.trim() || "Ce visiteur"} a restauré le musée des réussites de l&apos;Humanité le{" "}
            {new Date().toLocaleDateString("fr-FR", { dateStyle: "long" })}. Grâce à lui, les souvenirs de 2046 ne
            s&apos;effaceront pas.
          </p>
          <button type="button" className="plein" onClick={() => window.print()}>
            Imprimer le certificat
          </button>
        </section>
      ) : (
        <p className="doux">À 100 %, toutes les œuvres retrouvent leurs couleurs et un certificat vous attend ici.</p>
      )}
    </>
  );
}
