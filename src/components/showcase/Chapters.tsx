import type { RefObject } from "react";
import { services, whatsappLink, type ServiceId } from "@/config/site";

/** Serviços sobre o carro em 3D: cada um segura a tela enquanto o reparo acontece com a rolagem. */
export default function Chapters({ refs }: { refs: RefObject<Map<ServiceId, HTMLElement>> }) {
  return (
    <section aria-labelledby="servicos-title" className="relative">
      <h2 id="servicos-title" className="sr-only">
        Serviços
      </h2>
      {services.map((s, i) => (
        <article
          key={s.id}
          id={i === 0 ? "servicos" : undefined}
          aria-labelledby={`cap-${s.id}`}
          className={`pointer-events-none relative -mt-[100svh] -scroll-mt-20 ${i < services.length - 1 ? "h-[330svh]" : "h-[230svh]"}`}
          ref={(el) => {
            const map = refs.current;
            if (el) map.set(s.id, el);
            return () => void map.delete(s.id);
          }}
        >
          <div data-pin className="sticky top-0 flex h-svh items-end pb-8 pt-24 side:items-center side:pb-4 side:pt-20">
            <div className="wrap">
              <div data-text className="pointer-events-auto max-w-[26rem] side:max-w-[min(26rem,38vw)]">
                <h3 id={`cap-${s.id}`} className="title text-[clamp(2rem,min(4.6vw,8svh),4rem)]">
                  {s.name}
                </h3>
                <p className="mt-4 text-lg leading-relaxed text-chalk/85 [@media(max-height:480px)]:text-base">{s.body}</p>
                <div className="mt-6 flex items-center gap-4 text-sm font-medium" aria-hidden>
                  <span>Antes</span>
                  <span className="h-1 flex-1 overflow-hidden rounded-full bg-white/20">
                    <span className="repair-bar block h-full rounded-full bg-signal" />
                  </span>
                  <span>Depois</span>
                </div>
                <a href={whatsappLink(`Olá, Berger! Quero um orçamento de ${s.name.toLowerCase()}.`)} target="_blank" rel="noopener" className="btn btn-signal mt-7">
                  Orçar este serviço
                </a>
                <p className="mt-5 text-sm text-chalk/65 [@media(max-height:480px)]:hidden">Simulação em 3D, só para ilustrar o serviço.</p>
              </div>
            </div>
          </div>
        </article>
      ))}
    </section>
  );
}
