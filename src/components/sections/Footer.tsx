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
          Modelo 3D:{" "}
          <a href="https://sketchfab.com/3d-models/bmw-m3-competition-g80-0550ac4d2a3846b3bb75370eb8ef84c1" target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-chalk">
            BMW M3 Competition G80
          </a>
          , de SLBofficial, adaptado (
          <a href="https://creativecommons.org/licenses/by/4.0/deed.pt-br" target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-chalk">
            CC BY 4.0
          </a>
          )
        </p>
      </div>
    </footer>
  );
}
