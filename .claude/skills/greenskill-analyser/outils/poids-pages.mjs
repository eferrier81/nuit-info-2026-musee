// Poids de pages d'un site qui tourne (npm run build puis npx next start -p 3100).
// Pour chaque page : HTML et JavaScript (les <script src> de la page), en octets bruts et compressés (gzip).
// Utilisation : node poids-pages.mjs http://localhost:3100 / /salles /oeuvres/vaccin-arn

import { gzipSync } from "node:zlib";

const [base = "http://localhost:3100", ...chemins] = process.argv.slice(2);
const pages = chemins.length ? chemins : ["/"];

const octets = async (url) => Buffer.from(await (await fetch(url)).arrayBuffer());
const ko = (n) => (n / 1024).toFixed(1).padStart(7);

console.log("page".padEnd(28), "HTML brut", "HTML gzip", "JS brut", "  JS gzip", "fichiers JS");
for (const chemin of pages) {
  const html = await octets(base + chemin);
  const scripts = [...new Set([...html.toString().matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => m[1]))];
  let brut = 0;
  let gz = 0;
  for (const src of scripts) {
    const js = await octets(new URL(src, base).href);
    brut += js.length;
    gz += gzipSync(js).length;
  }
  console.log(
    chemin.padEnd(28),
    ko(html.length),
    "  " + ko(gzipSync(html).length),
    ko(brut),
    "  " + ko(gz),
    String(scripts.length).padStart(6),
  );
}
console.log("(tailles en Ko)");
