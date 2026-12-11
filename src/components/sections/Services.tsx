import Image from "next/image";
import { services, site } from "@/config/site";
import ServiceArt from "./ServiceArt";
import PolishLab from "@/components/polish/PolishLab";

export default function Services() {
  return (
    <section id="servicos" aria-labelledby="servicos-title" className="relative border-t border-line">
      <div className="mx-auto max-w-[1400px] px-5 pb-10 pt-24 sm:px-8 sm:pt-32">
        <div className="grid gap-6 lg:grid-cols-12">
          <p className="label text-signal lg:col-span-3">Serviços · 05 capítulos</p>
          <h2 id="servicos-title" className="display text-[clamp(2.4rem,6vw,5.5rem)] lg:col-span-9">
            Cada dano tem <br className="hidden sm:block" />o seu jeito de sair.
          </h2>
        </div>
      </div>

      {services.map((s, i) => {
        const photos = site.servicePhotos[s.id];
        const flip = i % 2 === 1;
        return (
          <article key={s.id} id={`servico-${s.id}`} aria-labelledby={`t-${s.id}`} className="chapter relative border-t border-line">
            <div className="chapter-light lightbar absolute inset-x-0 top-0 origin-left" aria-hidden />
            <div className="mx-auto grid max-w-[1400px] gap-8 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-12 lg:gap-10">
              <div className={`lg:col-span-5 ${flip ? "lg:order-2 lg:col-start-8" : ""}`}>
                <div className="lg:sticky lg:top-28">
                  <div className="flex items-start gap-5">
                    <span className="display outline-num text-[5.5rem] leading-[0.8] sm:text-[8rem]" aria-hidden>
                      {s.number}
                    </span>
                    <p className="label mt-2 text-signal">{s.kicker}</p>
                  </div>
                  <h3 id={`t-${s.id}`} className="display mt-6 text-[clamp(2rem,4.2vw,3.6rem)]">
                    {s.name}
                  </h3>
                  <p className="mt-5 max-w-md text-lg leading-relaxed text-chalk/80">{s.body}</p>
                  <p className="mt-6 flex items-center gap-3 text-sm text-steel">
                    <span className="h-px w-8 bg-signal" aria-hidden />
                    {s.detail}
                  </p>
                </div>
              </div>
              <div className={`lg:col-span-7 ${flip ? "lg:order-1 lg:col-start-1" : ""}`}>
                <div className="relative aspect-[4/3] overflow-hidden border border-line">
                  {photos.length ? (
                    <Image src={photos[0].src} alt={photos[0].alt} width={photos[0].width} height={photos[0].height} sizes="(min-width: 1024px) 58vw, 100vw" className="h-full w-full object-cover" />
                  ) : (
                    <ServiceArt id={s.id} />
                  )}
                  <span className="label absolute left-3 top-3 bg-ink/70 px-2 py-1 text-chalk/80 backdrop-blur">
                    {s.number} / {s.name}
                  </span>
                </div>
                {photos.length > 1 && (
                  <div className="mt-3 grid grid-cols-3 gap-3">
                    {photos.slice(1, 4).map((p) => (
                      <Image key={p.src} src={p.src} alt={p.alt} width={p.width} height={p.height} sizes="20vw" className="aspect-[4/3] w-full border border-line object-cover" />
                    ))}
                  </div>
                )}
              </div>
            </div>

            {s.id === "espelhamento" && (
              <div id="polimento" className="mx-auto max-w-[1400px] scroll-mt-20 px-5 pb-24 sm:px-8">
                <div className="mb-6 flex flex-col justify-between gap-3 border-t border-line pt-8 sm:flex-row sm:items-end">
                  <h4 className="display text-3xl sm:text-4xl">
                    Pegue a politriz<span className="text-signal">.</span>
                  </h4>
                  <p className="max-w-md text-sm text-steel">
                    Arraste sobre a pintura riscada. Os riscos finos saem logo; os mais fundos pedem mais passadas, como na vida real.
                  </p>
                </div>
                <PolishLab />
              </div>
            )}
          </article>
        );
      })}
    </section>
  );
}
