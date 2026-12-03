"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { menu } from "@/lib/menu";

export default function Menu() {
  const ici = usePathname();
  const actif = (href: string) => (href === "/" ? ici === "/" : ici.startsWith(href));

  return (
    <header className="entete">
      <a className="evitement" href="#contenu">
        Aller au contenu
      </a>
      <Link className="logo" href="/">
        Musée des réussites
      </Link>
      <nav aria-label="Menu principal">
        {menu.map(({ href, nom }) => (
          <Link key={href} href={href} aria-current={actif(href) ? "page" : undefined}>
            {nom}
          </Link>
        ))}
      </nav>
    </header>
  );
}
