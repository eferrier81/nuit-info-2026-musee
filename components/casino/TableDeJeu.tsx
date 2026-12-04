"use client";

import { accomplir } from "@/lib/mission";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { oeuvres, type Oeuvre } from "@/lib/oeuvres";
import {
  BONUS_RARETE,
  GAIN_JACKPOT,
  MISE_MAX,
  SERIE_JACKPOT,
  chanceDeReussite,
  choisirOeuvre,
  cote,
  donnerCarteLocale,
  enregistrerPartie,
  gainPotentiel,
  niveauAdapte,
  niveauDuJoueur,
  piegePrefere,
} from "@/lib/casino/croupier";
import { modifierEtat, useEtatCasino } from "@/lib/casino/etat";
import { jouerSon } from "@/lib/casino/son";
import { LIBELLES_TECHNIQUE, NIVEAUX, type Carte } from "@/lib/casino/types";
import Croupier from "./Croupier";
import FicheOeuvre, { NOMS_SALLES } from "./FicheOeuvre";
import styles from "./casino.module.css";

type Phase = "attente" | "distribution" | "mise" | "revelation";
type Resultat = { gagne: boolean; delta: number; jackpot: boolean };

const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];

const ORIGINES: Record<Carte["origine"], string> = {
  ia: "🤖 Écrite par l'IA (Claude)",
  fichier: "Carte du musée",
  generateur: "⚙️ Tirée par l'algorithme du Croupier",
};

const REPLIQUES = {
  tirage: [
    "Faites vos jeux ! Vrai, ou est-ce que je bluffe ?",
    "Regarde-moi bien dans les yeux… Je ne cligne jamais.",
    "Cette carte-là, je l'ai préparée rien que pour toi.",
    "Les jeux sont ouverts. Prends ton temps, les jetons ne s'envolent pas.",
  ],
  gagne: [
    "Bien joué ! Tu ne t'es pas laissé avoir.",
    "Joli coup. Je vais devoir mieux cacher mon jeu.",
    "Touché. Tu as l'œil d'un vrai détective.",
  ],
  perdu: [
    "Ha ! Mais ne t'en fais pas : un bluff démasqué ne trompe plus jamais.",
    "Raté cette fois. Lis l'explication, la prochaine sera pour toi.",
    "Je t'ai eu ! Retiens bien la ruse, je la ressortirai.",
  ],
};

function auHasard<T>(liste: T[]): T {
  return liste[Math.floor(Math.random() * liste.length)];
}

function pourcentage(x: number): string {
  return `${Math.round(x * 100)} %`;
}

export default function TableDeJeu({ oeuvreInitiale }: { oeuvreInitiale?: string }) {
  const etat = useEtatCasino();
  const { jetons, profil, son, vegas } = etat;
  const niveauJoueur = niveauDuJoueur(profil.elo);

  const [phase, setPhase] = useState<Phase>("attente");
  const [carte, setCarte] = useState<Carte | null>(null);
  const [chance, setChance] = useState(0.5);
  const [mise, setMise] = useState(1);
  const [indiceVu, setIndiceVu] = useState(false);
  const [resultat, setResultat] = useState<Resultat | null>(null);
  const [message, setMessage] = useState(
    "Bienvenue à ma table ! Je vais te montrer des affirmations sur les œuvres du musée. À toi de deviner si elles sont vraies… ou si je bluffe.",
  );
  const [fiche, setFiche] = useState<Oeuvre | null>(
    () => oeuvres.find((o) => o.id === oeuvreInitiale) ?? null,
  );
  const [pluie, setPluie] = useState<{ gauche: number; delai: number }[] | null>(null);
  const [logoTourne, setLogoTourne] = useState(false);

  const titreResultat = useRef<HTMLHeadingElement>(null);
  const boutonTirer = useRef<HTMLButtonElement>(null);
  const clicsLogo = useRef(0);
  const konami = useRef<string[]>([]);

  const oeuvreCarte = carte ? oeuvres.find((o) => o.id === carte.oeuvreId) ?? null : null;
  const miseEffective = Math.min(mise, jetons);
  const gainSiJuste = oeuvreCarte ? gainPotentiel(Math.max(1, miseEffective), chance, oeuvreCarte.rarete) : 0;
  const toutesLues = oeuvres.every((o) => etat.oeuvresLues.includes(o.id));
  const piege = piegePrefere(profil);

  async function tirer() {
    if (phase === "distribution") return;
    setPhase("distribution");
    setResultat(null);
    setIndiceVu(false);
    setMessage("Je bats les cartes…");
    jouerSon("carte", son);

    const niveau = niveauAdapte(profil.elo);
    const oeuvre = choisirOeuvre(oeuvres, profil);
    let nouvelle: Carte;
    try {
      const reponse = await fetch("/api/cartes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oeuvreId: oeuvre.id, niveau, piege, cartesVues: profil.cartesVues }),
        signal: AbortSignal.timeout(25_000),
      });
      if (!reponse.ok) throw new Error(`HTTP ${reponse.status}`);
      nouvelle = ((await reponse.json()) as { carte: Carte }).carte;
    } catch {
      // Serveur injoignable : le Croupier joue avec ses cartes maison.
      nouvelle = donnerCarteLocale(oeuvre, niveau, profil.cartesVues);
    }

    const p = chanceDeReussite(profil.elo, nouvelle.niveau);
    setCarte(nouvelle);
    setChance(p);
    setPhase("mise");
    setMessage(
      `${auHasard(REPLIQUES.tirage)} J'estime tes chances à ${pourcentage(p)} : je te paie donc à ${cote(p).toLocaleString("fr-FR")} contre 1.`,
    );
  }

  function repondre(choixVrai: boolean) {
    if (phase !== "mise" || !carte || !oeuvreCarte || jetons < 1) return;
    const gagne = choixVrai === carte.vrai;
    if (gagne && !carte.vrai) accomplir("bluff"); // bluff démasqué : la mission commune avance
    const misee = Math.max(1, miseEffective);
    const nouveauProfil = enregistrerPartie(profil, carte, oeuvreCarte.salle, gagne);
    const jackpot = gagne && nouveauProfil.serie % SERIE_JACKPOT === 0;
    const delta = (gagne ? gainSiJuste : -misee) + (jackpot ? GAIN_JACKPOT : 0);

    modifierEtat((e) => ({
      ...e,
      jetons: Math.max(0, e.jetons + delta),
      profil: { ...nouveauProfil, jackpots: nouveauProfil.jackpots + (jackpot ? 1 : 0) },
    }));
    setResultat({ gagne, delta, jackpot });
    setPhase("revelation");
    jouerSon(jackpot ? "jackpot" : gagne ? "gagne" : "perdu", son);

    const progression = niveauDuJoueur(nouveauProfil.elo);
    setMessage(
      progression !== niveauJoueur
        ? `${gagne ? auHasard(REPLIQUES.gagne) : auHasard(REPLIQUES.perdu)} Tu passes au niveau ${NIVEAUX[progression].libelle} : je cède ma place à une autre figure !`
        : gagne
          ? auHasard(REPLIQUES.gagne)
          : auHasard(REPLIQUES.perdu),
    );
    if (jackpot) {
      setPluie(Array.from({ length: 24 }, () => ({ gauche: Math.random() * 100, delai: Math.random() * 0.8 })));
    }
    requestAnimationFrame(() => titreResultat.current?.focus());
  }

  function acheterIndice() {
    if (phase !== "mise" || indiceVu || jetons < 2) return;
    modifierEtat((e) => ({ ...e, jetons: e.jetons - 1 }));
    setIndiceVu(true);
    jouerSon("jeton", son);
    setMessage(`Tu veux voir sous ma manche ? Soit… ${carte?.indice ?? ""}`);
  }

  function visiteAuHasard() {
    const nonLues = oeuvres.filter((o) => !etat.oeuvresLues.includes(o.id));
    setFiche(auHasard(nonLues.length > 0 ? nonLues : oeuvres));
    jouerSon("carte", son);
  }

  function ticketDeGrace() {
    modifierEtat((e) => ({ ...e, jetons: e.jetons + 3 }));
    setMessage("Tu as lu toutes les œuvres : la maison t'offre 3 jetons. Ici, on récompense la curiosité !");
    jouerSon("jeton", son);
  }

  function cliquerLogo() {
    clicsLogo.current += 1;
    setLogoTourne(false);
    requestAnimationFrame(() => setLogoTourne(true));
    jouerSon("jeton", son);
    if (clicsLogo.current === 7) {
      clicsLogo.current = 0;
      setMessage("7 clics… 7-7-7 ! Tu as trouvé mon jeton fétiche. Il n'a aucune valeur, comme tous mes jetons, mais il porte chance.");
    }
  }

  // Raccourcis clavier et code secret.
  useEffect(() => {
    function surTouche(e: KeyboardEvent) {
      if (pluie) {
        // Le jackpot est ouvert : Échap le ferme, le reste du jeu attend.
        if (e.key === "Escape") setPluie(null);
        return;
      }
      konami.current = [...konami.current, e.key].slice(-KONAMI.length);
      if (konami.current.join() === KONAMI.join()) {
        modifierEtat((s) => ({ ...s, vegas: !s.vegas }));
        setMessage(vegas ? "Retour au musée, on range les néons." : "Mode Las Vegas activé ! Les néons s'allument.");
        konami.current = [];
        return;
      }
      const cible = e.target as HTMLElement;
      if (e.ctrlKey || e.metaKey || e.altKey || cible.closest("input, textarea, select, dialog")) return;
      const touche = e.key.toLowerCase();
      if (touche === "t" && phase !== "mise") void tirer();
      else if (touche === "v") repondre(true);
      else if (touche === "b") repondre(false);
      else if (touche === "i") acheterIndice();
      else if (["1", "2", "3"].includes(touche) && phase === "mise") setMise(Number(touche));
    }
    window.addEventListener("keydown", surTouche);
    return () => window.removeEventListener("keydown", surTouche);
  });

  useEffect(() => {
    console.info(
      "%c♠ ♥ Le Croupier vous observe ♦ ♣\n%cIndice pour les curieux : ↑ ↑ ↓ ↓ ← → ← → B A",
      "font-size:16px;color:#f2c14e;background:#0b5d3b;padding:4px 8px",
      "color:#888",
    );
  }, []);

  const classeRarete = oeuvreCarte
    ? oeuvreCarte.rarete === "legendaire"
      ? styles.legendaire
      : oeuvreCarte.rarete === "rare"
        ? styles.rare
        : ""
    : "";

  return (
    <section className={`${styles.table} ${vegas ? styles.vegas : ""}`} aria-labelledby="titre-table">
      <div className={styles.bandeau}>
        <div className={styles.groupe}>
          <button
            type="button"
            className={styles.logo}
            onClick={cliquerLogo}
            aria-label="Jeton du musée"
          >
            <span className={`${styles.jeton} ${logoTourne ? styles.tourne : ""}`} aria-hidden="true" />
          </button>
          <div>
            <h1 id="titre-table" className={styles.titre}>
              Vrai ou bluff ?
            </h1>
          </div>
        </div>
        <div className={styles.groupe}>
          <span className={styles.pastille} aria-label={`${jetons} jetons`}>
            <span className={styles.jeton} aria-hidden="true" /> {jetons}
          </span>
          <span className={styles.pastille}>Série : {profil.serie % SERIE_JACKPOT}/{SERIE_JACKPOT}</span>
          <button type="button" className={styles.bouton} onClick={visiteAuHasard}>
            🎲 Œuvre au hasard
          </button>
          <button
            type="button"
            className={styles.bouton}
            aria-pressed={son}
            onClick={() => modifierEtat((e) => ({ ...e, son: !e.son }))}
          >
            {son ? "🔊 Son activé" : "🔇 Son coupé"}
          </button>
        </div>
      </div>
      <p className={styles.sousTitre}>
        Le Croupier du musée affirme quelque chose sur une œuvre. Mise des jetons : est-ce vrai, ou
        bluffe-t-il ? Les jetons n&apos;ont aucune valeur : ici on gagne seulement en savoir.
      </p>

      <div className={styles.grille}>
        <div>
          <Croupier niveau={niveauJoueur} message={message} />

          <div className={styles.scene}>
            <div className={`${styles.carte} ${phase === "revelation" ? styles.retournee : ""}`}>
              {carte && oeuvreCarte && phase !== "attente" && phase !== "distribution" ? (
                <>
                  <article
                    className={`${styles.face} ${classeRarete}`}
                    aria-hidden={phase === "revelation"}
                  >
                    <div className={styles.enteteCarte}>
                      <span className={styles.etiquette}>
                        Salle {NOMS_SALLES[oeuvreCarte.salle]} · {oeuvreCarte.nom}
                      </span>
                      <span className={carte.origine === "ia" ? styles.etiquetteIA : styles.etiquette}>
                        {ORIGINES[carte.origine]}
                      </span>
                    </div>
                    <p className={styles.affirmation}>{carte.affirmation}</p>
                    <div className={styles.enteteCarte}>
                      <span className={styles.etiquette}>Niveau {NIVEAUX[carte.niveau].libelle}</span>
                      <span className={styles.etiquette}>
                        Carte {oeuvreCarte.rarete.replace("legendaire", "légendaire")}
                        {BONUS_RARETE[oeuvreCarte.rarete] > 0 && ` · +${BONUS_RARETE[oeuvreCarte.rarete]} jeton${BONUS_RARETE[oeuvreCarte.rarete] > 1 ? "s" : ""} bonus`}
                      </span>
                    </div>
                    {indiceVu && (
                      <p>
                        <strong>Indice :</strong> {carte.indice}
                      </p>
                    )}
                  </article>
                  <article
                    className={`${styles.dos} ${classeRarete}`}
                    aria-hidden={phase !== "revelation"}
                  >
                    {resultat && (
                      <>
                        <h2
                          ref={titreResultat}
                          tabIndex={-1}
                          className={resultat.gagne ? styles.verdictGagne : styles.verdictPerdu}
                        >
                          {resultat.gagne ? "Gagné" : "Perdu"} : c&apos;était{" "}
                          {carte.vrai ? "VRAI" : "un BLUFF"} ({resultat.delta > 0 ? "+" : ""}
                          {resultat.delta} jeton{Math.abs(resultat.delta) > 1 ? "s" : ""})
                        </h2>
                        <p>{carte.affirmation}</p>
                        <p>{carte.explication}</p>
                        {!carte.vrai && carte.technique !== "aucune" && (
                          <p className={styles.note}>
                            Ruse du Croupier : {LIBELLES_TECHNIQUE[carte.technique]}.
                          </p>
                        )}
                        <div className={styles.actions}>
                          <button type="button" className={styles.bouton} onClick={() => setFiche(oeuvreCarte)}>
                            Découvrir l&apos;œuvre
                          </button>
                        </div>
                      </>
                    )}
                  </article>
                </>
              ) : (
                <div className={`${styles.face} ${styles.dosVide}`}>
                  <p>
                    {phase === "distribution" ? (
                      "Le Croupier distribue…"
                    ) : (
                      <>
                        <span aria-hidden="true">♠ ♥ ♦ ♣</span>
                        <br />
                        Tire une carte pour commencer
                      </>
                    )}
                  </p>
                </div>
              )}
            </div>
          </div>

          {phase === "mise" && carte && oeuvreCarte && (
            <div className={styles.panneau}>
              <div className={styles.cotes}>
                <p className={styles.cote}>
                  <span>Tes chances selon le Croupier</span>
                  <b>{pourcentage(chance)}</b>
                </p>
                <p className={styles.cote}>
                  <span>Cote proposée</span>
                  <b>{cote(chance).toLocaleString("fr-FR")} : 1</b>
                </p>
                <p className={styles.cote}>
                  <span>Si tu as raison</span>
                  <b>+{gainSiJuste}</b>
                </p>
              </div>
              <fieldset className={styles.mises}>
                <legend>Ta mise (touches 1, 2, 3)</legend>
                {Array.from({ length: MISE_MAX }, (_, i) => i + 1).map((n) => (
                  <div className={styles.mise} key={n}>
                    <input
                      type="radio"
                      id={`mise-${n}`}
                      name="mise"
                      value={n}
                      checked={miseEffective === n}
                      disabled={n > jetons}
                      onChange={() => {
                        setMise(n);
                        jouerSon("jeton", son);
                      }}
                    />
                    <label htmlFor={`mise-${n}`}>
                      <span className={styles.jeton} aria-hidden="true" /> {n} jeton{n > 1 ? "s" : ""}
                    </label>
                  </div>
                ))}
              </fieldset>
              {jetons < 1 ? (
                <p>
                  Plus de jetons ! Lis une œuvre du musée pour en gagner un.
                  {toutesLues && (
                    <>
                      {" "}
                      <button type="button" className={styles.boutonOr} onClick={ticketDeGrace}>
                        Demander un ticket de grâce (+3)
                      </button>
                    </>
                  )}
                </p>
              ) : (
                <div className={styles.actions}>
                  <button type="button" className={styles.boutonVrai} onClick={() => repondre(true)}>
                    C&apos;est vrai <span className={styles.touche}>V</span>
                  </button>
                  <button type="button" className={styles.boutonBluff} onClick={() => repondre(false)}>
                    C&apos;est un bluff <span className={styles.touche}>B</span>
                  </button>
                  <button
                    type="button"
                    className={styles.bouton}
                    onClick={acheterIndice}
                    disabled={indiceVu || jetons < 2}
                  >
                    Indice (−1 jeton) <span className={styles.touche}>I</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {phase !== "mise" && (
            <button
              ref={boutonTirer}
              type="button"
              className={styles.boutonOr}
              onClick={() => void tirer()}
              disabled={phase === "distribution"}
            >
              {phase === "revelation" ? "Carte suivante" : "Tirer une carte"} <span className={styles.touche}>T</span>
            </button>
          )}
        </div>

        <aside className={styles.groupe} style={{ flexDirection: "column", alignItems: "stretch" }}>
          <div className={styles.panneau}>
            <h2>Gagner des jetons</h2>
            <p className={styles.note}>
              Chaque œuvre lue rapporte 1 jeton. Plus tu connais le musée, plus tu repères les bluffs.
            </p>
            <ul className={styles.listeOeuvres}>
              {oeuvres.map((o) => {
                const lue = etat.oeuvresLues.includes(o.id);
                return (
                  <li key={o.id}>
                    <button type="button" className={styles.bouton} onClick={() => setFiche(o)}>
                      <span>{o.nom}</span>
                      <span aria-label={lue ? "déjà lue" : "1 jeton à gagner"}>{lue ? "✓" : "+1"}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className={styles.panneau}>
            <h2>Ce que le Croupier sait de toi</h2>
            <dl className={styles.stats}>
              <dt>Niveau</dt>
              <dd>{NIVEAUX[niveauJoueur].libelle}</dd>
              <dt>Cartes jouées</dt>
              <dd>{profil.joues}</dd>
              <dt>Bonnes réponses</dt>
              <dd>{profil.joues ? pourcentage(profil.gagnes / profil.joues) : "–"}</dd>
              <dt>Meilleure série</dt>
              <dd>{profil.meilleureSerie}</dd>
              <dt>Jackpots</dt>
              <dd>{profil.jackpots}</dd>
            </dl>
            <p className={styles.note}>
              {piege
                ? `La ruse qui te piège le plus : ${LIBELLES_TECHNIQUE[piege]}. Le Croupier va t'entraîner dessus.`
                : "Le Croupier observe encore ton jeu pour adapter ses bluffs."}
            </p>
            <p className={styles.note}>
              Tout reste dans ton navigateur. Raccourcis : T tirer, V vrai, B bluff, I indice.
            </p>
          </div>
          <p className={styles.note}>
            <Link className={styles.lien} href="/">
              ← Retour à l&apos;accueil du musée
            </Link>
          </p>
        </aside>
      </div>

      <FicheOeuvre
        oeuvre={fiche}
        onFermer={() => setFiche(null)}
        surGain={() => {
          jouerSon("jeton", son);
          setMessage("Un jeton de plus ! Le savoir, c'est la meilleure des mains.");
        }}
      />

      {resultat?.jackpot && pluie && (
        <div
          className={styles.jackpot}
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="jackpot-titre"
          onClick={() => setPluie(null)}
        >
          <div className={styles.pluie} aria-hidden="true">
            {pluie.map((g, i) => (
              <span key={i} style={{ left: `${g.gauche}%`, animationDelay: `${g.delai}s` }}>
                🪙
              </span>
            ))}
          </div>
          <div className={styles.jackpotBoite}>
            <p id="jackpot-titre">JACKPOT</p>
            <p>
              {SERIE_JACKPOT} bonnes réponses d&apos;affilée : +{GAIN_JACKPOT} jetons !
              <br />
              Tu sais démasquer les fausses informations.
            </p>
            <button type="button" className={styles.boutonOr} autoFocus onClick={() => setPluie(null)}>
              Encaisser
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
