"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import BeforeAfter from "./BeforeAfter";
import { services, whatsappLink, type ServiceId } from "@/config/site";

export default function Services() {
  const [open, setOpen] = useState<ServiceId>(services[0].id);
  const stage = useRef<HTMLDivElement>(null);
  const choose = (id: ServiceId) => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (document.startViewTransition && !calm) document.startViewTransition(() => flushSync(() => setOpen(id)));
    else setOpen(id);
    // no celular a imagem fica acima da lista: traz de volta se saiu da tela
    const el = stage.current;
    if (el && el.getBoundingClientRect().top < 80) el.scrollIntoView({ block: "start" });
  };
  const current = services.find((s) => s.id === open)!;

  return (
    <section id="servicos" aria-labelledby="servicos-title" className="bg-paper text-ink">
      <div className="wrap section">
        <h2 id="servicos-title" className="title max-w-[18ch] text-[clamp(2rem,4.6vw,4rem)]">
          Arraste e veja o que cada serviço resolve.
        </h2>

        <div className="mt-10 grid gap-8 lg:mt-14 lg:grid-cols-12 lg:gap-14">
          <div ref={stage} className="scroll-mt-4 lg:order-2 lg:col-span-7">
            <div key={current.id} className="service-stage">
              <BeforeAfter before={current.before} after={current.after} name={current.name} />
            </div>
            <p className="mt-3 text-sm text-ink/65">Simulação em 3D, só para ilustrar o serviço.</p>
          </div>

          <div className="lg:order-1 lg:col-span-5">
            {services.map((s) => {
              const on = s.id === open;
              return (
                <div key={s.id} className={`border-t-2 transition-colors duration-300 last:border-b-2 last:border-b-ink/15 ${on ? "border-t-ink" : "border-t-ink/15"}`}>
                  <h3>
                    <button type="button" onClick={() => choose(s.id)} aria-expanded={on} aria-controls={`servico-${s.id}`} className="group flex w-full items-center justify-between gap-4 py-5 text-left">
                      <span className={`title text-2xl transition-colors sm:text-3xl ${on ? "" : "text-ink/60 group-hover:text-ink"}`}>{s.name}</span>
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden className={`shrink-0 transition-transform duration-300 ${on ? "rotate-45" : ""}`}>
                        <path d="M12 5v14M5 12h14" />
                      </svg>
                    </button>
                  </h3>
                  <div id={`servico-${s.id}`} inert={!on} className={`grid transition-[grid-template-rows,opacity] duration-400 ease-out ${on ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                    <div className="overflow-hidden">
                      <p className="max-w-[46ch] text-lg leading-relaxed text-ink/80">{s.body}</p>
                      <a href={whatsappLink(`Olá, Berger! Quero um orçamento de ${s.name.toLowerCase()}.`)} target="_blank" rel="noopener" className="btn btn-ink mb-7 mt-5">
                        Orçar este serviço
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
