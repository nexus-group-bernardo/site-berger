import Link from "next/link";
import Logo from "@/components/ui/Logo";
import { fullAddress, site } from "@/config/site";

export default function Footer() {
  return (
    <footer className="border-t border-line bg-ink">
      <div className="wrap flex flex-col items-start gap-6 py-10 sm:flex-row sm:items-center sm:justify-between">
        <Logo className="h-24" />
        <p className="text-sm leading-relaxed text-steel sm:text-right">
          {site.name}
          <br />
          {fullAddress()}
          <br />
          {/* leva ao crédito exigido pela licença do modelo 3D (ver PENDENCIAS.md) */}
          <Link href="/creditos" className="underline underline-offset-2 hover:text-chalk">
            Créditos
          </Link>
        </p>
      </div>
    </footer>
  );
}
