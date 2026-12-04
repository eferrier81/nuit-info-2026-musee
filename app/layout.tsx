import type { Metadata } from "next";
import localFont from "next/font/local";
import BadgeEco from "@/components/BadgeEco";
import Menu from "@/components/Menu";
import "./globals.css";

const epilogue = localFont({ src: "./polices/epilogue.woff2", weight: "100 900", variable: "--epilogue" });

export const metadata: Metadata = {
  title: { default: "Le musée des réussites de l'Humanité", template: "%s, musée des réussites" },
  description: "Les réussites humaines de 2006 à 2046. Nuit de l'Info 2026.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={epilogue.variable}>
      <body>
        <noscript>
          <style>{".cadre img{filter:none!important}"}</style>
        </noscript>
        <Menu />
        <div id="contenu" tabIndex={-1}>
          {children}
        </div>
        <BadgeEco />
      </body>
    </html>
  );
}
