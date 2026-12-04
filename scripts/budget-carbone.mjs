// Budget carbone (défi Salvia) : le test GitHub échoue si une page devient trop lourde.
// Mesure le HTML et le JavaScript de chaque page (compressés en gzip, comme sur le réseau),
// estime le CO₂ et compare au budget.
// Utilisation : npm run build && npx next start -p 3100 & node scripts/budget-carbone.mjs http://localhost:3100

import { gzipSync } from "node:zlib";

const BUDGET_KO = 230; // par page, HTML + JS en gzip. Mesure de départ : environ 185 Ko.
const G_CO2_PAR_OCTET = (0.81 * 442) / 1e9; // Sustainable Web Design v3

const PAGES = [
  "/",
  "/salles",
  "/frise",
  "/couloir",
  "/oeuvres/image-trou-noir",
  "/visite?oeuvres=image-trou-noir,peau-imprimee",
  "/verification",
  "/capteur",
  "/cartes",
  "/livre-dor",
];

const base = process.argv[2] ?? "http://localhost:3100";

// Attend que le serveur réponde (30 s au plus).
for (let i = 0; ; i++) {
  try {
    await fetch(base);
    break;
  } catch {
    if (i > 60) throw new Error(`Le serveur ${base} ne répond pas.`);
    await new Promise((r) => setTimeout(r, 500));
  }
}

const octets = async (url) => {
  const r = await fetch(url);
  return { statut: r.status, contenu: Buffer.from(await r.arrayBuffer()) };
};

let depasse = 0;
console.log("page".padEnd(48), "statut", "   Ko gzip", "  g CO₂", "  budget");
for (const chemin of PAGES) {
  const { statut, contenu: html } = await octets(base + chemin);
  const scripts = [...new Set([...html.toString().matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => m[1]))];
  const styles = [...new Set([...html.toString().matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/g)].map((m) => m[1]))];
  let total = gzipSync(html).length;
  for (const src of [...scripts, ...styles]) total += gzipSync((await octets(new URL(src, base).href)).contenu).length;
  const ko = total / 1024;
  const ok = statut < 400 && ko <= BUDGET_KO;
  if (!ok) depasse++;
  console.log(
    chemin.slice(0, 47).padEnd(48),
    String(statut).padStart(6),
    ko.toFixed(1).padStart(10),
    (total * G_CO2_PAR_OCTET).toFixed(3).padStart(8),
    ok ? "      ok" : "  DÉPASSÉ",
  );
}
console.log(`Budget : ${BUDGET_KO} Ko par page (HTML + JS + CSS, gzip).`);
if (depasse) {
  console.error(`${depasse} page(s) hors budget ou en erreur. Passez /greenskill-analyser dessus.`);
  process.exit(1);
}
