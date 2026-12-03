import type { Metadata } from "next";
import Couloir from "@/components/Couloir";

export const metadata: Metadata = {
  title: "La visite",
  description: "Un couloir plongé dans le noir, où chaque œuvre s'éclaire au passage.",
};

export default function PageCouloir() {
  return <Couloir />;
}
