"use client";

import { useState } from "react";
import { fullAddress, mapsQuery, site, whatsappLink } from "@/config/site";

const DAYS: Record<string, string> = { Mo: "Seg", Tu: "Ter", We: "Qua", Th: "Qui", Fr: "Sex", Sa: "Sáb", Su: "Dom" };

export default function Location() {
  const [map, setMap] = useState(false);
  const a = site.address;
  const q = mapsQuery();
  return (
    <section id="endereco" aria-labelledby="endereco-title" className="border-t border-line">
      <div className="mx-auto grid max-w-[1400px] gap-10 px-5 py-24 sm:px-8 sm:py-32 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="label text-signal">Onde fica</p>
          <h2 id="endereco-title" className="display mt-4 text-[clamp(2.2rem,5vw,4.4rem)]">
            {a.street.split(",")[0]},<br />
            <span className="text-signal">{a.street.split(",")[1]?.trim()}</span>
          </h2>
          <address className="mt-6 not-italic text-lg text-chalk/80">
            {a.district}, {a.region} de {a.city}/{a.state}
          </address>
          {site.hours.length > 0 && (
            <dl className="mt-6 space-y-1 text-sm text-chalk/80">
              {site.hours.map((h) => (
                <div key={h.days.join()} className="flex gap-3">
                  <dt className="w-28 text-steel">{h.days.map((d) => DAYS[d] ?? d).join(", ")}</dt>
                  <dd>
                    {h.opens} às {h.closes}
                  </dd>
                </div>
              ))}
            </dl>
          )}
          <div className="mt-8 flex flex-wrap gap-3">
            <a className="btn-signal" href={`https://www.google.com/maps/dir/?api=1&destination=${q}`} target="_blank" rel="noopener">
              Traçar rota no Google Maps
            </a>
            <a className="btn-ghost !py-[0.85rem]" href={`https://waze.com/ul?q=${encodeURIComponent(fullAddress())}&navigate=yes`} target="_blank" rel="noopener">
              Abrir no Waze
            </a>
          </div>
          <dl className="mt-10 grid grid-cols-2 gap-6 border-t border-line pt-6 text-sm">
            <div>
              <dt className="label text-steel">Telefone</dt>
              <dd className="mt-1">
                <a href={`tel:${site.phone.e164}`} className="text-lg hover:text-signal">
                  {site.phone.display}
                </a>
              </dd>
            </div>
            <div>
              <dt className="label text-steel">WhatsApp</dt>
              <dd className="mt-1">
                <a href={whatsappLink("Olá, Berger! Vim pelo site.")} target="_blank" rel="noopener" className="text-lg hover:text-signal">
                  {site.whatsapp.display}
                </a>
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="label text-steel">Instagram</dt>
              <dd className="mt-1">
                <a href={site.instagram.url} target="_blank" rel="noopener" className="text-lg hover:text-signal">
                  {site.instagram.handle}
                </a>
              </dd>
            </div>
          </dl>
        </div>
        <div className="relative min-h-[360px] overflow-hidden border border-line lg:col-span-7">
          {map ? (
            <iframe
              title={`Mapa: ${site.name}`}
              src={`https://www.google.com/maps?q=${q}&output=embed`}
              className="absolute inset-0 h-full w-full grayscale invert-[0.92] hue-rotate-180"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          ) : (
            <button type="button" onClick={() => setMap(true)} className="group absolute inset-0 flex flex-col items-center justify-center gap-4 bg-ink-2 text-center">
              <MapMark />
              <span className="label text-chalk/80 group-hover:text-signal">Carregar mapa</span>
              <span className="max-w-xs text-xs text-steel">O mapa vem do Google e só carrega se você pedir.</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

function MapMark() {
  return (
    <svg width="220" height="160" viewBox="0 0 220 160" aria-hidden>
      <defs>
        <pattern id="mg" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" fill="none" stroke="rgba(255,255,255,0.06)" />
        </pattern>
      </defs>
      <rect width="220" height="160" fill="url(#mg)" />
      <circle cx="110" cy="80" r="40" fill="none" stroke="#f4d01c" strokeOpacity="0.25" />
      <circle cx="110" cy="80" r="22" fill="none" stroke="#f4d01c" strokeOpacity="0.5" />
      <path d="M110 52 a 18 18 0 0 1 18 18 c 0 14 -18 30 -18 30 s -18 -16 -18 -30 a 18 18 0 0 1 18 -18 Z" fill="#f4d01c" />
      <circle cx="110" cy="70" r="6" fill="#07080a" />
    </svg>
  );
}
