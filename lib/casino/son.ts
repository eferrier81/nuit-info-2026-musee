"use client";

/**
 * Petits sons de casino synthétisés (aucun fichier à télécharger).
 * Coupés par défaut : le visiteur les active lui-même.
 */

type Bruit = "carte" | "jeton" | "gagne" | "perdu" | "jackpot";

let contexte: AudioContext | null = null;

function note(ctx: AudioContext, frequence: number, debut: number, duree: number, type: OscillatorType = "sine") {
  const osc = ctx.createOscillator();
  const volume = ctx.createGain();
  osc.type = type;
  osc.frequency.value = frequence;
  volume.gain.setValueAtTime(0.12, ctx.currentTime + debut);
  volume.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + debut + duree);
  osc.connect(volume).connect(ctx.destination);
  osc.start(ctx.currentTime + debut);
  osc.stop(ctx.currentTime + debut + duree);
}

function froissement(ctx: AudioContext) {
  const duree = 0.12;
  const tampon = ctx.createBuffer(1, ctx.sampleRate * duree, ctx.sampleRate);
  const donnees = tampon.getChannelData(0);
  for (let i = 0; i < donnees.length; i++) donnees[i] = (Math.random() * 2 - 1) * (1 - i / donnees.length);
  const source = ctx.createBufferSource();
  const volume = ctx.createGain();
  volume.gain.value = 0.15;
  source.buffer = tampon;
  source.connect(volume).connect(ctx.destination);
  source.start();
}

export function jouerSon(bruit: Bruit, actif: boolean) {
  if (!actif || typeof window === "undefined") return;
  try {
    contexte ??= new AudioContext();
    const ctx = contexte;
    switch (bruit) {
      case "carte":
        froissement(ctx);
        break;
      case "jeton":
        note(ctx, 2200, 0, 0.06, "triangle");
        note(ctx, 2600, 0.05, 0.08, "triangle");
        break;
      case "gagne":
        [523, 659, 784].forEach((f, i) => note(ctx, f, i * 0.09, 0.2));
        break;
      case "perdu":
        note(ctx, 220, 0, 0.25, "sawtooth");
        note(ctx, 180, 0.15, 0.3, "sawtooth");
        break;
      case "jackpot":
        [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => note(ctx, f, i * 0.08, 0.18, "square"));
        break;
    }
  } catch {
    // Audio indisponible : on reste silencieux.
  }
}
