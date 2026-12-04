import type { Metadata } from "next";
import Link from "next/link";
import MemoSocle from "@/components/MemoSocle";
import TelephoneCapteur from "@/components/TelephoneCapteur";
import styles from "@/components/MemoSocle.module.css";
import { SEUIL, SEUIL_RETOUR, VIGILANCE } from "@/lib/capteur";
import { oeuvres } from "@/lib/oeuvres";
import { parcours, salleDe } from "@/lib/salles";

export const metadata: Metadata = {
  title: "Le MémoSocle",
  description: "Le socle connecté qui mesure l'air autour de chaque œuvre et ferme la vitrine avant que le souvenir s'efface.",
};

export default async function PageCapteur({ searchParams }: PageProps<"/capteur">) {
  const { oeuvre: demande } = await searchParams;
  const oeuvre = oeuvres.find((o) => o.id === demande) ?? parcours[0];

  return (
    <main style={{ "--lumiere": salleDe(oeuvre).lumiere } as React.CSSProperties}>
      <p className="doux">Défi myDiL · objet connecté</p>
      <h1>Le MémoSocle</h1>
      <p>
        Un socle placé sous chaque œuvre. Il mesure la chaleur, l&apos;humidité et la lumière autour du souvenir.
        Si le souvenir commence à s&apos;effacer, il ferme la vitrine et prévient la garde.
      </p>

      <p>
        <Link href="/capteur/controle">Voir les 15 socles dans la salle de contrôle</Link>
      </p>

      <MemoSocle key={oeuvre.id} oeuvre={oeuvre} />

      <TelephoneCapteur oeuvreId={oeuvre.id} />

      <h2>L&apos;objet en bref</h2>
      <dl className={styles.fiche}>
        <div>
          <dt>Ce qu&apos;il mesure</dt>
          <dd>
            La température, l&apos;humidité de l&apos;air et la lumière qui tombe sur l&apos;œuvre, une fois par
            seconde. Il garde la dernière minute en mémoire.
          </dd>
        </div>
        <div>
          <dt>Où il se trouve</dt>
          <dd>
            Dans le socle, sous la vitrine de chaque œuvre. Les capteurs sont à quelques centimètres du souvenir.
          </dd>
        </div>
        <div>
          <dt>À quoi il sert</dt>
          <dd>
            Les souvenirs du futur s&apos;effacent quand l&apos;air autour d&apos;eux change trop. Le socle le voit
            avant nous, et agit seul, même la nuit.
          </dd>
        </div>
        <div>
          <dt>Comment il calcule</dt>
          <dd>
            Il part de 100 % et retire des points quand on s&apos;éloigne de 20 °C et de 50 % d&apos;humidité, ou
            quand on dépasse 50 lux. Ce sont les conditions conseillées pour les objets fragiles des musées.
          </dd>
        </div>
      </dl>

      <h2>Comment il réagit</h2>
      <ul className={styles.etats}>
        <li>
          <span className={styles.icone} style={{ background: "#0aac23" }} aria-hidden="true">
            ✓
          </span>
          <span>
            <strong>Stable</strong>, {VIGILANCE} % et plus : lumière verte, rien à faire.
          </span>
        </li>
        <li>
          <span className={styles.icone} style={{ background: "#fbb315" }} aria-hidden="true">
            !
          </span>
          <span>
            <strong>Fragile</strong>, de {SEUIL} à {VIGILANCE - 1} % : lumière orange, on surveille.
          </span>
        </li>
        <li>
          <span className={styles.icone} style={{ background: "#dc3c3d" }} aria-hidden="true">
            ✕
          </span>
          <span>
            <strong>En train de s&apos;effacer</strong>, sous {SEUIL} % : lumière rouge qui clignote, la vitrine se
            ferme et la garde est prévenue.
          </span>
        </li>
      </ul>
      <p>
        La vitrine ne se rouvre qu&apos;au-dessus de {SEUIL_RETOUR} %. Cet écart évite qu&apos;elle s&apos;ouvre et se
        ferme sans arrêt quand la mesure hésite autour du seuil. Le socle prévient aussi <em>avant</em> l&apos;alerte :
        il prolonge la tendance des 6 dernières secondes et annonce dans combien de temps le seuil sera franchi.
      </p>

      <h2>Les autres socles</h2>
      <ul className={styles.autres}>
        {parcours.map((o, i) => (
          <li key={o.id}>
            <Link href={`/capteur?oeuvre=${o.id}`} aria-current={o.id === oeuvre.id ? "page" : undefined}>
              n° {String(i + 1).padStart(2, "0")} · {o.nom}
            </Link>
          </li>
        ))}
      </ul>

      <p className="doux petit">
        Démonstration : les mesures sont simulées. Le seul vrai capteur est l&apos;accéléromètre de votre téléphone,
        si vous l&apos;allumez.
      </p>
    </main>
  );
}
