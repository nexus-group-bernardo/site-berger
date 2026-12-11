import Image from "next/image";
import { site, whatsappLink } from "@/config/site";

const STEPS = [
  { t: "Avise a seguradora", d: "Abra o sinistro pelo canal da sua seguradora. Guarde o número que ela passar." },
  { t: "Chame a Berger", d: "Mande no WhatsApp o número do sinistro, as fotos e o que aconteceu." },
  { t: "Vistoria e liberação", d: "A seguradora vistoria e autoriza o serviço, do jeito que a apólice prevê." },
  { t: "Reparo", d: "Com a liberação, o carro entra para o reparo combinado." },
  { t: "Retirada", d: "Você confere o serviço e leva o carro." },
];

export default function Insurance() {
  return (
    <section id="seguro" aria-labelledby="seguro-title" className="relative border-t border-line">
      <div className="carbon absolute inset-0 -z-10 opacity-60" aria-hidden />
      <div className="mx-auto max-w-[1400px] px-5 py-24 sm:px-8 sm:py-32">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="label text-signal">Pelo seguro</p>
            <h2 id="seguro-title" className="display mt-4 text-[clamp(2.2rem,5vw,4.4rem)]">
              Bateu? A gente conhece o caminho.
            </h2>
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <p className="text-lg leading-relaxed text-chalk/80">
              A Berger atende serviços de grandes seguradoras. Se você vai usar o seguro, o caminho costuma ser este. Na dúvida sobre a sua, pergunte no WhatsApp antes de abrir o sinistro.
            </p>
            <p className="mt-3 text-sm text-steel">Cobertura, franquia e autorização são definidas pela sua seguradora e pela sua apólice.</p>
          </div>
        </div>

        <ol className="relative mt-16 grid gap-0 md:grid-cols-5">
          <span className="absolute left-[11px] top-3 h-[calc(100%-1.5rem)] w-px bg-line md:left-0 md:top-[11px] md:h-px md:w-full" aria-hidden />
          {STEPS.map((s, i) => (
            <li key={s.t} className="relative pb-10 pl-10 md:pb-0 md:pl-0 md:pr-6">
              <span className="absolute left-0 top-0 grid h-6 w-6 place-items-center border border-signal bg-ink font-mono text-[11px] text-signal md:relative">
                {i + 1}
              </span>
              <h3 className="mt-0 text-lg font-semibold md:mt-5">{s.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-chalk/70">{s.d}</p>
            </li>
          ))}
        </ol>

        <div className="mt-14 flex flex-col gap-6 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
          {site.insurers.length > 0 ? (
            <ul className="flex flex-wrap items-center gap-x-8 gap-y-4" aria-label="Seguradoras atendidas">
              {site.insurers.map((ins) =>
                ins.logo ? (
                  <li key={ins.name}>
                    <Image src={ins.logo} alt={ins.name} width={120} height={40} className="h-8 w-auto opacity-80 grayscale" />
                  </li>
                ) : (
                  <li key={ins.name} className="label text-chalk/80">
                    {ins.name}
                  </li>
                ),
              )}
            </ul>
          ) : (
            <p className="text-sm text-steel">Quer saber se atendemos a sua seguradora? É só perguntar.</p>
          )}
          <a href={whatsappLink("Olá, Berger! Vou usar o seguro. Vocês atendem a minha seguradora?")} target="_blank" rel="noopener" className="btn-signal shrink-0">
            Perguntar pela minha seguradora
          </a>
        </div>
      </div>
    </section>
  );
}
