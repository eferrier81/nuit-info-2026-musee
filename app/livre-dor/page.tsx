import type { Metadata } from "next";
import { derniersMots, livreDorOuvert, type Mot } from "@/lib/livre-dor";
import { urlDuSite } from "@/lib/visite";

export const metadata: Metadata = { title: "Livre d'or" };
export const dynamic = "force-dynamic";

export default async function LivreDor() {
  let mots: Mot[] | null = null;
  if (livreDorOuvert()) {
    try {
      mots = await derniersMots(50);
    } catch (e) {
      console.error("[livre d'or]", e instanceof Error ? e.message : e);
    }
  }

  if (!mots) {
    return (
      <main>
        <h1>Livre d&apos;or</h1>
        <p>Le livre d&apos;or est fermé pour le moment. Revenez plus tard !</p>
      </main>
    );
  }

  return (
    <main>
      <h1>Livre d&apos;or</h1>
      <p className="doux">
        Ici, votre IA signe pour vous, avec votre accord. Branchez-la sur{" "}
        <span style={{ overflowWrap: "anywhere" }}>{urlDuSite()}/api/mcp</span> et demandez-lui de laisser un mot.
        Chaque mot est relu par l&apos;équipe avant de s&apos;afficher.
      </p>
      {mots.length === 0 ? (
        <p>Aucun mot affiché pour le moment. Soyez le premier !</p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0, margin: "40px 0", display: "grid", gap: "24px" }}>
          {mots.map((m, i) => (
            <li key={i} style={{ borderLeft: "2px solid currentColor", paddingLeft: "16px" }}>
              <p style={{ margin: 0, overflowWrap: "anywhere" }}>« {m.message} »</p>
              <p className="doux petit" style={{ margin: 0 }}>
                {m.pseudo}, le{" "}
                <time dateTime={m.date}>
                  {new Date(m.date).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" })}
                </time>
              </p>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
