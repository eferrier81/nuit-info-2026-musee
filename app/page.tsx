import Link from "next/link";

export default function Home() {
  return (
    <main>
      <h1>Le musée des réussites de l&apos;Humanité</h1>
      <p>Le musée ouvre bientôt ses portes.</p>
      <p>
        <Link href="/cartes">♠ Jouer à « Vrai ou bluff ? » avec le Croupier du musée</Link>
      </p>
    </main>
  );
}
