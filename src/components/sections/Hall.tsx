import Image from "next/image";
import { site } from "@/config/site";

/**
 * Carros marcantes que passaram pela oficina. Só aparece com fotos reais
 * (site.hall). Sem entradas, a seção não é renderizada.
 */
export default function Hall() {
  if (!site.hall.length) return null;
  return (
    <section id="marcantes" aria-labelledby="marcantes-title" className="border-t border-line">
      <div className="mx-auto max-w-[1400px] px-5 py-24 sm:px-8">
        <p className="label text-signal">Passaram por aqui</p>
        <h2 id="marcantes-title" className="display mt-4 text-[clamp(2.2rem,5vw,4.4rem)]">
          Carros que a gente não esquece.
        </h2>
        <div className="mt-12 space-y-24">
          {site.hall.map((car, i) => (
            <article key={car.car} className="grid gap-6 lg:grid-cols-12">
              <div className={`lg:col-span-4 ${i % 2 ? "lg:order-2 lg:col-start-9" : ""}`}>
                <h3 className="display text-4xl">{car.car}</h3>
                <p className="mt-4 text-chalk/75">{car.note}</p>
              </div>
              <div className={`grid gap-3 lg:col-span-8 ${car.photos.length > 1 ? "grid-cols-2" : ""} ${i % 2 ? "lg:order-1" : ""}`}>
                {car.photos.slice(0, 3).map((p, k) => (
                  <Image key={p.src} src={p.src} alt={p.alt} width={p.width} height={p.height} sizes="(min-width:1024px) 60vw, 100vw" className={`h-full w-full border border-line object-cover ${k === 0 && car.photos.length > 2 ? "col-span-2" : ""}`} />
                ))}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
