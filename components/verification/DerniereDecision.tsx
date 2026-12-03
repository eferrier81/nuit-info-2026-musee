"use client";
import { dateHeure, LIBELLES, useDecisions } from "@/lib/decisions";
import { millions } from "@/lib/verification";

export default function DerniereDecision() {
  const [d] = useDecisions();
  if (!d) return null;
  return (
    <p className="doux petit">
      Votre dernière décision, le {dateHeure(d.date)} : {LIBELLES[d.choix].toLowerCase()} pour « {d.oeuvre} » (
      {millions(d.avant)} avec l&apos;erreur, {millions(d.apres)} après correction).
    </p>
  );
}
