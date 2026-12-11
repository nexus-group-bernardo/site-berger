import { fullAddress, mapsQuery, site, whatsappLink } from "@/config/site";

const DAYS: Record<string, string> = { Mo: "Seg", Tu: "Ter", We: "Qua", Th: "Qui", Fr: "Sex", Sa: "Sáb", Su: "Dom" };

export default function Location() {
  const a = site.address;
  const q = mapsQuery();
  const contacts = [
    { k: "WhatsApp", v: site.whatsapp.display, href: whatsappLink("Olá, Berger! Vim pelo site.") },
    { k: "Telefone", v: site.phone.display, href: `tel:${site.phone.e164}` },
    { k: "Instagram", v: site.instagram.handle, href: site.instagram.url },
  ];
  return (
    <section id="contato" aria-labelledby="contato-title" className="bg-ink">
      <div className="wrap section grid gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="reveal lg:col-span-5">
          <h2 id="contato-title" className="title text-[clamp(2rem,4.6vw,4rem)]">
            Traga o carro.
          </h2>
          <address className="mt-5 text-xl not-italic leading-snug text-chalk/85">
            {a.street}
            <br />
            {a.district}, {a.city}/{a.state}
          </address>
          {site.hours.length > 0 && (
            <dl className="mt-5 space-y-1 text-chalk/85">
              {site.hours.map((h) => (
                <div key={h.days.join()} className="flex gap-3">
                  <dt>{h.days.map((d) => DAYS[d] ?? d).join(", ")}</dt>
                  <dd>
                    {h.opens} às {h.closes}
                  </dd>
                </div>
              ))}
            </dl>
          )}
          <div className="mt-7 flex flex-wrap gap-3">
            <a className="btn btn-signal" href={`https://www.google.com/maps/dir/?api=1&destination=${q}`} target="_blank" rel="noopener">
              Traçar rota
            </a>
            <a className="btn btn-glass" href={`https://waze.com/ul?q=${encodeURIComponent(fullAddress())}&navigate=yes`} target="_blank" rel="noopener">
              Abrir no Waze
            </a>
          </div>
          <dl className="mt-10 border-b border-line">
            {contacts.map((c) => (
              <div key={c.k} className="flex items-center justify-between gap-4 border-t border-line">
                <dt className="text-steel">{c.k}</dt>
                <dd>
                  <a href={c.href} {...(c.href.startsWith("http") ? { target: "_blank", rel: "noopener" } : {})} className="block py-3.5 text-lg font-semibold transition-colors hover:text-signal">
                    {c.v}
                  </a>
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="reveal relative min-h-[360px] overflow-hidden rounded-2xl bg-ink-3 lg:col-span-7">
          <iframe
            title={`Mapa: ${site.name}`}
            src={`https://www.google.com/maps?q=${q}&output=embed`}
            className="absolute inset-0 h-full w-full border-0 grayscale invert-[0.92] hue-rotate-180"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </div>
    </section>
  );
}
