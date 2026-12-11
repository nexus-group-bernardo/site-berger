"use client";

import { useEffect, useState } from "react";
import Wordmark from "./Wordmark";
import { site, whatsappLink } from "@/config/site";
import { WhatsIcon } from "@/components/damage/DamageSection";

const NAV = [
  { href: "#servicos", label: "Serviços" },
  { href: "#polimento", label: "Polimento" },
  { href: "#onde-doi", label: "Onde dói" },
  { href: "#seguro", label: "Seguro" },
  { href: "#endereco", label: "Endereço" },
];

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${scrolled || open ? "border-b border-line bg-ink/85 backdrop-blur-md" : "border-b border-transparent"}`}>
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:bg-signal focus:px-3 focus:py-2 focus:text-ink">
        Pular para o conteúdo
      </a>
      <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-6 px-5 sm:px-8">
        <a href="#topo" className="shrink-0" aria-label={`${site.name}, início`}>
          <Wordmark />
        </a>
        <nav aria-label="Seções" className="ml-auto hidden items-center gap-7 lg:flex">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} className="label text-chalk/75 transition hover:text-signal">
              {n.label}
            </a>
          ))}
        </nav>
        <a href={`tel:${site.phone.e164}`} className="label ml-auto hidden text-chalk/75 hover:text-signal md:block lg:ml-0">
          {site.phone.display}
        </a>
        <a href={whatsappLink("Olá, Berger! Vim pelo site.")} target="_blank" rel="noopener" aria-label="Falar com a Berger no WhatsApp" className="btn-signal ml-auto !px-3 !py-2 text-sm md:ml-0">
          <WhatsIcon /> <span className="hidden sm:inline">WhatsApp</span>
        </a>
        <button type="button" className="grid h-10 w-10 place-items-center border border-line lg:hidden" aria-expanded={open} aria-controls="menu-movel" aria-label="Menu" onClick={() => setOpen((o) => !o)}>
          <span className="relative block h-3 w-4">
            <span className={`absolute left-0 top-0 h-px w-4 bg-chalk transition ${open ? "translate-y-1.5 rotate-45" : ""}`} />
            <span className={`absolute bottom-0 left-0 h-px w-4 bg-chalk transition ${open ? "-translate-y-1.5 -rotate-45" : ""}`} />
          </span>
        </button>
      </div>
      {open && (
        <nav id="menu-movel" aria-label="Seções" className="border-t border-line px-5 pb-6 pt-2 lg:hidden">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} onClick={() => setOpen(false)} className="display block border-b border-line py-4 text-2xl">
              {n.label}
            </a>
          ))}
          <a href={`tel:${site.phone.e164}`} className="label mt-4 block text-steel">
            Telefone {site.phone.display}
          </a>
        </nav>
      )}
    </header>
  );
}
