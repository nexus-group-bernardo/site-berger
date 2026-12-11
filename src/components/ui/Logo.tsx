import Image from "next/image";
import { site } from "@/config/site";

/** Logo oficial. Texto branco e cinza: usar somente sobre fundo escuro. */
export default function Logo({ className = "", priority = false }: { className?: string; priority?: boolean }) {
  return <Image src={site.logo.src} alt={site.name} width={site.logo.width} height={site.logo.height} preload={priority} sizes="280px" className={`w-auto ${className}`} />;
}
