import DamageSection from "@/components/damage/DamageSection";

export default function WhereItHurts() {
  return (
    <section id="onde-doi" aria-labelledby="onde-doi-title" className="scroll-mt-16 border-t border-line">
      <div className="mx-auto max-w-[1400px] px-5 py-24 sm:px-8 sm:py-32">
        <div className="mb-12 grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="label text-signal">Pré-orçamento pelo WhatsApp</p>
            <h2 id="onde-doi-title" className="display mt-4 text-[clamp(2.6rem,7vw,6.5rem)]">
              Mostre onde dói.
            </h2>
          </div>
          <p className="self-end text-lg leading-relaxed text-chalk/75 lg:col-span-5">
            Marque no carro onde está cada dano, diga o modelo e se vai usar seguro. A mensagem chega pronta no WhatsApp da Berger, com a lista de fotos que ajudam a avaliar.
          </p>
        </div>
        <DamageSection />
      </div>
    </section>
  );
}
