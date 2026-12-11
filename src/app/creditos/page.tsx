import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Créditos",
  description: "Créditos dos materiais de terceiros usados no site.",
  alternates: { canonical: "/creditos" },
  robots: { index: false },
};

const link = "underline underline-offset-4 hover:text-signal";

/** A licença CC BY 4.0 do modelo 3D exige autor, fonte, licença e aviso de adaptação. */
export default function Credits() {
  return (
    <main className="wrap flex min-h-svh flex-col items-start justify-center py-16">
      <h1 className="title text-4xl sm:text-5xl">Créditos</h1>
      <p className="mt-6 max-w-[60ch] text-lg leading-relaxed text-chalk/85">
        Modelo 3D do carro:{" "}
        <a href="https://sketchfab.com/3d-models/bmw-m3-competition-g80-0550ac4d2a3846b3bb75370eb8ef84c1" target="_blank" rel="noopener" className={link}>
          BMW M3 Competition G80
        </a>
        , de SLBofficial, adaptado para este site. Licença{" "}
        <a href="https://creativecommons.org/licenses/by/4.0/deed.pt-br" target="_blank" rel="noopener" className={link}>
          CC BY 4.0
        </a>
        .
      </p>
      <Link href="/" className="btn btn-signal mt-10">
        Voltar ao site
      </Link>
    </main>
  );
}
