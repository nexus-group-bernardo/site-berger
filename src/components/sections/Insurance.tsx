import Image from "next/image";
import WhatsIcon from "@/components/ui/WhatsIcon";
import { site, whatsappLink } from "@/config/site";

const STEPS = [
  { t: "Abra o sinistro", d: "Avise a seguradora e guarde o número que ela passar." },
  { t: "Chame a Berger", d: "Mande no WhatsApp o número do sinistro e as fotos do carro." },
  { t: "Deixe com a gente", d: "Com o serviço liberado pela seguradora, o carro entra para o reparo." },
];

/** Logos largos e estreitos com a mesma área, para nenhum parecer maior que o outro. */
function logoWidth({ width, height }: { width: number; height: number }) {
  return Math.round(Math.sqrt((3600 * width) / height));
}

export default function Insurance() {
  return (
    <section id="seguro" aria-labelledby="seguro-title" className="bg-signal text-ink">
      <div className="wrap section">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 id="seguro-title" className="title text-[clamp(2rem,4.6vw,4rem)]">
              Bateu? Atendemos <br className="hidden sm:block" />
              pelo seguro.
            </h2>
          </div>
          <a href={whatsappLink("Olá, Berger! Vou usar o seguro. Vocês atendem a minha seguradora?")} target="_blank" rel="noopener" className="btn btn-ink self-start lg:self-auto">
            <WhatsIcon /> Perguntar pela minha seguradora
          </a>
        </div>

        <ol className="mt-12 grid gap-8 md:grid-cols-3 md:gap-10">
          {STEPS.map((s, i) => (
            <li key={s.t} className="reveal flex gap-4 border-t-2 border-ink pt-5">
              <span className="title text-2xl" aria-hidden>
                {i + 1}.
              </span>
              <div>
                <h3 className="title text-2xl">{s.t}</h3>
                <p className="mt-2 max-w-[34ch] text-lg leading-snug">{s.d}</p>
              </div>
            </li>
          ))}
        </ol>

        {site.insurers.length > 0 && (
          <div className="mt-16 sm:mt-20">
            <h3 className="text-lg font-medium">Seguradoras que atendemos</h3>
            <ul className="mt-7 flex flex-wrap items-center gap-x-9 gap-y-8 sm:gap-x-12 xl:justify-between xl:gap-x-6">
              {site.insurers.map((ins) => (
                <li key={ins.name} className="text-xl font-semibold">
                  {ins.logo ? <Image src={ins.logo.src} alt={ins.name} width={ins.logo.width} height={ins.logo.height} sizes="200px" style={{ width: logoWidth(ins.logo), height: "auto" }} /> : ins.name}
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="mt-14 text-sm">Cobertura, franquia e autorização são definidas pela sua seguradora e pela sua apólice.</p>
      </div>
    </section>
  );
}
