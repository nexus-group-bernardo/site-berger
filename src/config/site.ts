/**
 * Dados da Berger Estética Automotiva.
 *
 * Tudo o que está aqui foi informado pelo cliente. Campos vazios (null / [])
 * são PENDÊNCIAS: o site esconde o trecho correspondente até que sejam
 * preenchidos. Veja PENDENCIAS.md na raiz do projeto.
 */

export type Photo = {
  src: string; // caminho em /public, ex.: "/fotos/martelinho-01.jpg"
  alt: string;
  width: number;
  height: number;
};

export type HallEntry = {
  car: string; // ex.: "Opala SS 1979"
  note: string; // o que foi feito, com palavras do cliente
  photos: Photo[]; // somente fotos reais da oficina
};

export const site = {
  name: "Berger Estética Automotiva",
  shortName: "Berger",
  slogan: "O que a gente puder, a gente repara!",

  /** Domínio definitivo. PENDENTE: troque quando houver. */
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://site-berger.vercel.app",

  address: {
    street: "Rua Dona Alzira, 740",
    district: "Sarandi",
    region: "Zona Norte",
    city: "Porto Alegre",
    state: "RS",
    country: "BR",
    /** PENDENTE: CEP não informado. */
    postalCode: null as string | null,
    /**
     * PENDENTE: coordenadas exatas não informadas. A rota usa o endereço em
     * texto, que funciona sem elas. Preencha para melhorar o SEO local.
     */
    geo: null as { lat: number; lng: number } | null,
  },

  phone: { display: "(51) 3239-7070", e164: "+555132397070" },
  whatsapp: { display: "(51) 99590-8983", number: "5551995908983" },
  instagram: {
    handle: "@bergerautomotiva",
    url: "https://www.instagram.com/bergerautomotiva/",
  },

  /**
   * PENDENTE: horário de funcionamento. Formato schema.org, ex.:
   * [{ days: ["Mo","Tu","We","Th","Fr"], opens: "08:00", closes: "18:00" }]
   */
  hours: [] as { days: string[]; opens: string; closes: string }[],

  /**
   * PENDENTE: o cliente atende "grandes seguradoras", mas não disse quais.
   * Não inventar. Quando confirmado, liste os nomes (e logos autorizados).
   */
  insurers: [] as { name: string; logo?: string }[],

  /** PENDENTE: fotos reais por serviço. Sem foto, o capítulo usa ilustração. */
  servicePhotos: {
    martelinho: [] as Photo[],
    arranhoes: [] as Photo[],
    espelhamento: [] as Photo[],
    lavagem: [] as Photo[],
    higienizacao: [] as Photo[],
  },

  /** PENDENTE: carros marcantes que passaram pela oficina (fotos reais). */
  hall: [] as HallEntry[],

  /**
   * Logo oficial. PENDENTE: enviar o arquivo vetorial (SVG) ou PNG com fundo
   * transparente e apontar aqui, ex.: "/brand/berger-logo.svg". Enquanto for
   * null, o site usa uma assinatura tipográfica provisória.
   */
  logo: null as string | null,
} as const;

export const services = [
  {
    id: "martelinho",
    number: "01",
    name: "Martelinho de ouro",
    kicker: "Amassado sem pintura",
    body: "Granizo, porta de estacionamento, batida leve. Quando a pintura está inteira, o amassado é trabalhado por dentro da peça, pouco a pouco, até a chapa voltar ao desenho de fábrica.",
    detail: "A pintura original fica onde está.",
  },
  {
    id: "arranhoes",
    number: "02",
    name: "Reparo de arranhões",
    kicker: "Risco, raspão, marca de garagem",
    body: "Primeiro a gente mede até onde o risco chegou. Se ficou no verniz, sai no polimento. Se passou para a cor, a área é preparada e recebe o reparo localizado.",
    detail: "Cada risco tem uma profundidade. O reparo segue ela.",
  },
  {
    id: "espelhamento",
    number: "03",
    name: "Espelhamento",
    kicker: "Polimento técnico",
    body: "Lavagem, descontaminação e polimento em etapas, com politriz e compostos, para tirar marcas de lavagem, manchas e riscos finos. O reflexo volta a desenhar as luzes sem distorção.",
    detail: "Você pode testar logo abaixo.",
  },
  {
    id: "lavagem",
    number: "04",
    name: "Lavagem",
    kicker: "Por fora, com cuidado",
    body: "Lavagem detalhada da lataria, rodas e caixas de roda, com produtos próprios para pintura automotiva e secagem sem arrastar sujeira na superfície.",
    detail: "Lavar direito também protege a pintura.",
  },
  {
    id: "higienizacao",
    number: "05",
    name: "Higienização interna",
    kicker: "Bancos, carpete, painel, teto",
    body: "Limpeza profunda do interior: estofados, carpetes, forro, painel e saídas de ar. Tira sujeira acumulada, manchas e odores do dia a dia.",
    detail: "O lado do carro em que você passa o tempo todo.",
  },
] as const;

export type ServiceId = (typeof services)[number]["id"];

export function fullAddress() {
  const a = site.address;
  return `${a.street} - ${a.district}, ${a.city} - ${a.state}`;
}

export function mapsQuery() {
  return encodeURIComponent(`${site.name}, ${fullAddress()}`);
}

export function whatsappLink(message: string) {
  return `https://wa.me/${site.whatsapp.number}?text=${encodeURIComponent(message)}`;
}
