"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

// Défi Salvia : le poids réel de la page, mesuré par le navigateur du visiteur, et son CO₂ estimé.
// Modèle Sustainable Web Design v3 : 0,81 kWh par Go transféré, 442 g de CO₂ par kWh (moyenne mondiale).
const G_CO2_PAR_OCTET = (0.81 * 442) / 1e9;

type Mesure = { octets: number; fichiers: number; cache: boolean };

function mesurer(depuis: number, premiere: boolean): Mesure {
  const entrees = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
  const recentes = entrees.filter((e) => premiere || e.startTime >= depuis);
  let octets = recentes.reduce((t, e) => t + (e.transferSize || 0), 0);
  if (premiere) {
    const [nav] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    octets += nav?.transferSize ?? 0;
  }
  const cache = recentes.length > 0 && recentes.every((e) => e.transferSize === 0);
  return { octets, fichiers: recentes.length + (premiere ? 1 : 0), cache };
}

export default function BadgeEco() {
  const chemin = usePathname();
  const [mesure, setMesure] = useState<Mesure | null>(null);
  const [premiere, setPremiere] = useState(true);

  useEffect(() => {
    const depuis = performance.now();
    const minuteur = window.setTimeout(() => {
      setMesure(mesurer(depuis, premiere));
      setPremiere(false);
    }, 1500);
    return () => window.clearTimeout(minuteur);
    // On mesure à chaque nouvelle page ; `premiere` ne doit pas relancer la mesure.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chemin]);

  if (!mesure) return null;
  const ko = Math.round(mesure.octets / 1024);
  const co2 = (mesure.octets * G_CO2_PAR_OCTET).toLocaleString("fr-FR", { maximumFractionDigits: 3 });

  return (
    <footer className="badge-eco doux petit" aria-label="Poids de la page">
      🌱{" "}
      {mesure.cache
        ? "Cette page est venue du cache : 0 Ko transféré, presque aucun CO₂."
        : `Cette page : ${ko.toLocaleString("fr-FR")} Ko transférés, environ ${co2} g de CO₂.`}{" "}
      Mesuré par votre navigateur. Budget contrôlé à chaque ajout de code (défi Salvia).
    </footer>
  );
}
