"use client";

import { useEffect, useState } from "react";
import Logo from "./Logo";
import WhatsIcon from "./WhatsIcon";
import { site, whatsappLink } from "@/config/site";

const NAV = [
  { href: "#servicos", label: "Serviços" },
  { href: "#seguro", label: "Seguro" },
  { href: "#contato", label: "Contato" },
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
    <header className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${scrolled || open ? "bg-ink" : ""}`}>
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-10 focus:bg-signal focus:px-3 focus:py-2 focus:text-ink">
        Pular para o conteúdo
      </a>
      <div className="wrap flex h-20 items-center gap-4">
        <a href="#topo" className="mr-auto shrink-0" aria-label={`${site.name}, início`}>
          <Logo className="h-14 sm:h-16" priority />
        </a>
        <nav aria-label="Seções" className="mr-4 hidden items-center gap-8 md:flex">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} className="py-2 font-medium text-chalk/85 transition-colors hover:text-signal">
              {n.label}
            </a>
          ))}
        </nav>
        <a href={whatsappLink("Olá, Berger! Vim pelo site.")} target="_blank" rel="noopener" aria-label="WhatsApp da Berger" className="btn btn-signal !px-3.5 sm:!px-5">
          <WhatsIcon /> <span className="hidden sm:inline">WhatsApp</span>
        </a>
        <button type="button" className="grid h-12 w-12 place-items-center rounded-full bg-white/10 md:hidden" aria-expanded={open} aria-controls="menu-movel" aria-label="Menu" onClick={() => setOpen((o) => !o)}>
          <span className="relative block h-3 w-5" aria-hidden>
            <span className={`absolute left-0 top-0 h-0.5 w-5 bg-chalk transition ${open ? "translate-y-[5px] rotate-45" : ""}`} />
            <span className={`absolute bottom-0 left-0 h-0.5 w-5 bg-chalk transition ${open ? "-translate-y-[5px] -rotate-45" : ""}`} />
          </span>
        </button>
      </div>
      {open && (
        <nav id="menu-movel" aria-label="Seções" className="wrap pb-6 md:hidden">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} onClick={() => setOpen(false)} className="title block border-t border-line py-4 text-2xl">
              {n.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
