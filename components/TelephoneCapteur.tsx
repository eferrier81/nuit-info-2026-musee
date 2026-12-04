"use client";
import { useEffect, useRef, useState } from "react";
import { CAUSES, etatDe, type Cause } from "@/lib/capteur";
import { declencher, normaliser, useReseau } from "@/lib/memosocle";
import styles from "@/components/MemoSocle.module.css";

// Défi myDiL : le téléphone du visiteur devient un vrai capteur.
// Son accéléromètre détecte une secousse (un choc contre la vitrine) et déclenche une panne.
// Quand la vitrine se ferme, le téléphone vibre, comme celui de la garde.

const SEUIL_SECOUSSE = 18; // m/s², au-delà de la gravité : un geste franc, pas un simple mouvement
const PAUSE_MS = 4000;

type Statut = "eteint" | "ecoute" | "refuse" | "absent";

type MotionAvecPermission = typeof DeviceMotionEvent & { requestPermission?: () => Promise<"granted" | "denied"> };

export default function TelephoneCapteur({ oeuvreId }: { oeuvreId: string }) {
  const reseau = useReseau();
  const socle = reseau?.socles[oeuvreId] ?? null;
  const etat = socle ? etatDe(socle) : "stable";
  const [statut, setStatut] = useState<Statut>("eteint");
  const [derniere, setDerniere] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const pause = useRef(0);

  // Écoute l'accéléromètre tant que le capteur est allumé.
  useEffect(() => {
    if (statut !== "ecoute") return;
    const surMouvement = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity;
      if (!a || a.x === null || a.y === null || a.z === null) return;
      const force = Math.abs(Math.hypot(a.x, a.y, a.z) - 9.81);
      const maintenant = Date.now();
      if (force < SEUIL_SECOUSSE || maintenant < pause.current) return;
      pause.current = maintenant + PAUSE_MS;
      const causes = Object.keys(CAUSES) as Cause[];
      const cause = causes[Math.floor(Math.random() * causes.length)];
      declencher(oeuvreId, cause);
      setDerniere(`Secousse de ${force.toFixed(0)} m/s² : panne « ${CAUSES[cause].nom} » déclenchée.`);
    };
    window.addEventListener("devicemotion", surMouvement);
    return () => window.removeEventListener("devicemotion", surMouvement);
  }, [statut, oeuvreId]);

  // La vitrine se ferme : le téléphone vibre.
  useEffect(() => {
    if (statut === "ecoute" && etat === "efface" && "vibrate" in navigator) navigator.vibrate([300, 120, 300, 120, 600]);
  }, [etat, statut]);

  async function allumer() {
    if (typeof DeviceMotionEvent === "undefined") {
      setStatut("absent");
      return;
    }
    const Motion = DeviceMotionEvent as MotionAvecPermission;
    if (typeof Motion.requestPermission === "function") {
      try {
        setStatut((await Motion.requestPermission()) === "granted" ? "ecoute" : "refuse");
      } catch {
        setStatut("refuse");
      }
      return;
    }
    setStatut("ecoute");
  }

  async function montrerQr() {
    const QRCode = (await import("qrcode")).default;
    setQr(await QRCode.toString(window.location.href, { type: "svg", margin: 1, color: { dark: "#000", light: "#fff" } }));
  }

  return (
    <section aria-labelledby="titre-telephone">
      <h2 id="titre-telephone">Votre téléphone devient un capteur</h2>
      <p>
        Ouvrez cette page sur un téléphone, allumez le capteur, puis secouez-le : c&apos;est un choc contre la
        vitrine. Le socle déclenche une panne, et quand la vitrine se ferme, le téléphone vibre comme celui de la
        garde.
      </p>
      <div className={styles.boutons}>
        {statut === "ecoute" ? (
          <button type="button" onClick={() => setStatut("eteint")}>
            Éteindre le capteur
          </button>
        ) : (
          <button type="button" className="plein" onClick={allumer}>
            Allumer le capteur du téléphone
          </button>
        )}
        {socle?.cause && (
          <button type="button" onClick={() => normaliser(oeuvreId)}>
            Réparer la panne
          </button>
        )}
        <button type="button" onClick={montrerQr}>
          Ouvrir sur mon téléphone (QR code)
        </button>
      </div>
      <p role="status" className="doux petit">
        {statut === "ecoute" && (derniere ?? "Capteur allumé : secouez le téléphone.")}
        {statut === "refuse" && "Accès aux mouvements refusé. Autorisez-le dans les réglages du navigateur."}
        {statut === "absent" && "Cet appareil n'a pas d'accéléromètre : ouvrez la page sur un téléphone."}
      </p>
      {qr && (
        <div
          style={{ width: 200, background: "#fff", padding: 8 }}
          role="img"
          aria-label="QR code de cette page"
          dangerouslySetInnerHTML={{ __html: qr }}
        />
      )}
    </section>
  );
}
