import Link from "next/link";
import ChiffreVerifie from "@/components/ChiffreVerifie";
import Compteur from "@/components/Compteur";
import Tableau from "@/components/Tableau";
import { oeuvres } from "@/lib/oeuvres";
import { oeuvresDeSalle, salles } from "@/lib/salles";

const vedette = oeuvres.find((o) => o.id === "batterie-algues") ?? oeuvres[0];

export default function Accueil() {
  return (
    <main className="accueil">
      <section className="ouverture">
        <div>
          <h1>Se souvenir de 2046</h1>
          <p>
            Nous revenons de 2046. Nous y avons vu tout ce que l&apos;Humanité va réussir, mais nos
            souvenirs s&apos;effacent déjà. Entrez dans le musée et sauvez-les un par un.
          </p>
          <p className="actions">
            <Link className="plein" href="/couloir">
              Entrer dans le musée
            </Link>
            <Link href="/salles">Visiter sans la 3D</Link>
          </p>
          <Compteur ids={oeuvres.map((o) => o.id)} />
        </div>
        <Link className="vedette" href={`/oeuvres/${vedette.id}`}>
          <Tableau oeuvre={vedette} sizes="(max-width: 820px) 90vw, 560px" decoratif tot />
          <span className="nom">{vedette.nom}</span>
        </Link>
      </section>

      <ChiffreVerifie />

      <section aria-labelledby="titre-salles">
        <h2 id="titre-salles">Cinq salles</h2>
        <ul className="mots">
          {salles.map((s) => {
            const n = oeuvresDeSalle(s.id).length;
            return (
              <li key={s.id} style={{ "--lumiere": s.lumiere } as React.CSSProperties}>
                <Link href={`/salles/${s.id}`}>
                  {s.nom}
                  <span className="doux">
                    {n} souvenir{n > 1 ? "s" : ""}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
