"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { accomplir, useRestauration } from "@/lib/mission";
import styles from "./Mission.module.css";

// La jauge commune, dans l'en-tête de chaque page.
export default function JaugeMission({ total }: { total: number }) {
  const { pourcent } = useRestauration(total);
  const chemin = usePathname();
  // Ouvrir une visite préparée par une IA (lien /visite du serveur MCP) : mission Cyberg accomplie.
  useEffect(() => {
    if (chemin === "/visite") accomplir("guide");
  }, [chemin]);
  return (
    <Link href="/mission" className={styles.jauge} aria-label={`Musée restauré à ${pourcent} %. Voir la mission`}>
      <span>Musée restauré {pourcent} %</span>
      <span className={styles.barre} aria-hidden="true">
        <span style={{ width: `${pourcent}%` }} />
      </span>
    </Link>
  );
}
