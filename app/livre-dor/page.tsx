import type { Metadata } from "next";
import { derniersMots } from "@/lib/livre-dor";

export const metadata: Metadata = { title: "Livre d'or" };
export const dynamic = "force-dynamic";

export default async function LivreDor() {
  const mots = await derniersMots(50);
  return (
    <main>
      <h1>Livre d&apos;or</h1>
      <p className="doux">
        Les visiteurs laissent ici un mot. Leur IA peut aussi le faire pour eux, toujours avec leur accord.
      </p>
      {mots.length === 0 ? (
        <p>Personne n&apos;a encore signé. Soyez le premier !</p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0, margin: "40px 0", display: "grid", gap: "24px" }}>
          {mots.map((m, i) => (
            <li key={i} style={{ borderLeft: "2px solid currentColor", paddingLeft: "16px" }}>
              <p style={{ margin: 0 }}>« {m.message} »</p>
              <p className="doux petit" style={{ margin: 0 }}>
                {m.pseudo}, le <time dateTime={m.date}>{new Date(m.date).toLocaleDateString("fr-FR")}</time>
              </p>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
