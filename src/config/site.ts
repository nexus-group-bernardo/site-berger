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
   * EXEMPLO, NÃO CONFIRMADO: seguradoras conhecidas só para montar o layout.
   * Trocar pela lista real do cliente ANTES DE PUBLICAR. Com a lista vazia, o
   * bloco some do site. Logos em preto com fundo transparente; são marcas
   * registradas, confirmar a autorização de uso.
   */
  insurers: [
    { name: "Porto Seguro", logo: { src: "/seguradoras/porto.webp", width: 560, height: 128 } },
    { name: "Bradesco Seguros", logo: { src: "/seguradoras/bradesco.webp", width: 560, height: 89 } },
    { name: "Allianz", logo: { src: "/seguradoras/allianz.webp", width: 560, height: 139 } },
    { name: "Tokio Marine", logo: { src: "/seguradoras/tokio-marine.webp", width: 560, height: 131 } },
    { name: "HDI Seguros", logo: { src: "/seguradoras/hdi.webp", width: 549, height: 200 } },
    { name: "Mapfre", logo: { src: "/seguradoras/mapfre.webp", width: 444, height: 200 } },
    { name: "Zurich", logo: { src: "/seguradoras/zurich.webp", width: 560, height: 129 } },
  ] as { name: string; logo?: { src: string; width: number; height: number } }[],

  /** PENDENTE: carros marcantes que passaram pela oficina (fotos reais). */
  hall: [] as HallEntry[],

  /**
   * Logo recortada da imagem enviada pelo cliente (captura de tela), com fundo
   * transparente. PENDENTE: trocar pelo arquivo vetorial (SVG) quando houver.
   */
  logo: { src: "/brand/berger-logo.png", width: 1150, height: 553 },
} as const;

/**
 * before/after: hoje são simulações em 3D. Ao receber fotos reais da oficina
 * (mesmo ângulo, 4:3), basta trocar os caminhos e tirar o aviso em Services.tsx.
 */
export const services = [
  {
    id: "funilaria",
    name: "Funilaria e pintura",
    body: "Reparos na lataria, lanternagem e pintura automotiva. Atendemos também serviços de seguradoras.",
    before: "/servicos/m3-funilaria-antes.webp",
    after: "/servicos/m3-funilaria-depois.webp",
  },
  {
    id: "martelinho",
    name: "Martelinho de ouro",
    body: "Remoção de pequenos amassados sem precisar repintar. A pintura original do carro continua lá.",
    before: "/servicos/m3-martelinho-antes.webp",
    after: "/servicos/m3-martelinho-depois.webp",
  },
  {
    id: "estetica",
    name: "Estética e revitalização",
    body: "Lavagem técnica, polimento, espelhamento e restauração visual para o carro voltar a brilhar.",
    before: "/servicos/m3-estetica-antes.webp",
    after: "/servicos/m3-estetica-depois.webp",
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
