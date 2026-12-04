"use client";

// La voix du musée : celle du navigateur (Web Speech API). Gratuite, sans clé, marche hors ligne.
// Utilisée par le guide de /visite (Cyberg) et par le Croupier (CGI).

export function voixDisponible(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function voixFrancaise(): SpeechSynthesisVoice | undefined {
  const voix = window.speechSynthesis.getVoices();
  return voix.find((v) => v.lang === "fr-FR") ?? voix.find((v) => v.lang.startsWith("fr"));
}

export type Ton = { hauteur?: number; vitesse?: number };

/** Lit un texte. `fin` est appelé quand la phrase est finie. Renvoie une fonction pour couper. */
export function parler(texte: string, fin?: () => void, ton: Ton = {}): () => void {
  if (!voixDisponible()) {
    fin?.();
    return () => {};
  }
  const synthese = window.speechSynthesis;
  const phrase = new SpeechSynthesisUtterance(texte);
  phrase.lang = "fr-FR";
  const v = voixFrancaise();
  if (v) phrase.voice = v;
  phrase.rate = ton.vitesse ?? 1;
  phrase.pitch = ton.hauteur ?? 1;
  let coupe = false;
  phrase.onend = () => {
    if (!coupe) fin?.();
  };
  phrase.onerror = () => {
    if (!coupe) fin?.();
  };
  synthese.speak(phrase);
  return () => {
    coupe = true;
    synthese.cancel();
  };
}

export function taire() {
  if (voixDisponible()) window.speechSynthesis.cancel();
}
