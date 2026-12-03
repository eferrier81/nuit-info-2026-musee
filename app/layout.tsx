import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Le musée des réussites de l'Humanité",
  description: "Les réussites humaines de 2006 à 2046. Nuit de l'Info 2026.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
