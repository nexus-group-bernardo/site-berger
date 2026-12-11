"use client";

import { useEffect, useState } from "react";
import { whatsappLink } from "@/config/site";
import { WhatsIcon } from "@/components/damage/DamageSection";

export default function WhatsAppFab() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > window.innerHeight * 0.8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <a
      href={whatsappLink("Olá, Berger! Vim pelo site.")}
      target="_blank"
      rel="noopener"
      aria-label="Falar com a Berger no WhatsApp"
      tabIndex={show ? 0 : -1}
      className={`fixed bottom-4 right-4 z-40 grid h-14 w-14 place-items-center bg-signal text-ink shadow-[0_8px_30px_rgba(0,0,0,0.5)] transition duration-300 sm:bottom-6 sm:right-6 ${show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"}`}
    >
      <WhatsIcon />
    </a>
  );
}
