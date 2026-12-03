"use client";
import { useSouvenirs } from "@/lib/souvenirs";

type Props = { id: string; className: string; style: React.CSSProperties; children: React.ReactNode };

export default function MarqueSauve({ id, className, style, children }: Props) {
  const sauve = useSouvenirs().includes(id);
  return (
    <span className={className} data-sauve={sauve} style={style}>
      {children}
    </span>
  );
}
