import type { Metadata } from "next";
import Couloir from "@/components/Couloir";

export const metadata: Metadata = {
  title: "La visite",
  description: "Un musée en 3D : un hall et cinq salles, une par thème, qui s'éclairent au passage.",
};

export default function PageCouloir() {
  return <Couloir />;
}
