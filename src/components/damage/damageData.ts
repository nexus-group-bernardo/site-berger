export type BodyType = "hatch" | "sedan" | "suv" | "picape";

export const BODY_TYPES: { id: BodyType; name: string }[] = [
  { id: "hatch", name: "Hatch" },
  { id: "sedan", name: "Sedã" },
  { id: "suv", name: "SUV" },
  { id: "picape", name: "Picape" },
];

export type PartId =
  | "parachoque_diant"
  | "capo"
  | "paralama_de"
  | "paralama_dd"
  | "porta_de"
  | "porta_dd"
  | "porta_te"
  | "porta_td"
  | "lateral_te"
  | "lateral_td"
  | "teto"
  | "traseira"
  | "parachoque_tras";

/** Índice numérico usado no shader (atributo por vértice). 0 = sem peça. */
export const PART_IDS: PartId[] = [
  "parachoque_diant",
  "capo",
  "paralama_de",
  "paralama_dd",
  "porta_de",
  "porta_dd",
  "porta_te",
  "porta_td",
  "lateral_te",
  "lateral_td",
  "teto",
  "traseira",
  "parachoque_tras",
];
export const partIndex = (p: PartId) => PART_IDS.indexOf(p) + 1;

export function partName(p: PartId, body: BodyType): string {
  const rear: Record<BodyType, string> = {
    hatch: "Tampa traseira",
    sedan: "Tampa do porta-malas",
    suv: "Tampa traseira",
    picape: "Caçamba e tampa",
  };
  const names: Record<PartId, string> = {
    parachoque_diant: "Para-choque dianteiro",
    capo: "Capô",
    paralama_de: "Para-lama dianteiro esquerdo",
    paralama_dd: "Para-lama dianteiro direito",
    porta_de: "Porta dianteira esquerda",
    porta_dd: "Porta dianteira direita",
    porta_te: "Porta traseira esquerda",
    porta_td: "Porta traseira direita",
    lateral_te: "Lateral traseira esquerda",
    lateral_td: "Lateral traseira direita",
    teto: "Teto",
    traseira: rear[body],
    parachoque_tras: "Para-choque traseiro",
  };
  return names[p];
}

export type DamageType = "amassado" | "arranhao" | "sem_brilho" | "trinca";

export const DAMAGE_TYPES: {
  id: DamageType;
  name: string;
  short: string;
  color: string;
  hint: string;
  service: string;
  photos: string[];
}[] = [
  {
    id: "amassado",
    name: "Amassado",
    short: "AM",
    color: "#f4d01c",
    hint: "Chapa afundada, com ou sem a pintura inteira",
    service: "Martelinho de ouro",
    photos: [
      "Uma de longe, com a peça inteira no quadro",
      "Uma de lado, quase rente à lataria, para mostrar a profundidade",
      "Uma com o reflexo de uma luz passando por cima do amassado",
    ],
  },
  {
    id: "arranhao",
    name: "Arranhão",
    short: "AR",
    color: "#ff5a1f",
    hint: "Risco, raspão, marca de garagem",
    service: "Reparo de arranhões",
    photos: [
      "Uma de longe, com a peça inteira",
      "Uma de perto, com uma moeda ou chave ao lado para dar escala",
      "Passe a unha de leve: conte na mensagem se ela engancha no risco",
    ],
  },
  {
    id: "sem_brilho",
    name: "Sem brilho",
    short: "SB",
    color: "#7cc4ff",
    hint: "Pintura opaca, manchada ou cheia de marcas finas",
    service: "Espelhamento",
    photos: [
      "Uma à luz do dia mostrando o reflexo na peça",
      "Uma comparando com outra peça do carro que esteja boa",
    ],
  },
  {
    id: "trinca",
    name: "Trinca",
    short: "TR",
    color: "#e84b8a",
    hint: "Peça rachada, quebrada ou com encaixe solto",
    service: "Avaliação na oficina",
    photos: ["Uma da peça inteira", "Uma de perto da trinca", "Se algum encaixe soltou, uma mostrando onde"],
  },
];

export const damageInfo = (t: DamageType) => DAMAGE_TYPES.find((d) => d.id === t)!;

export type Damage = {
  id: string;
  part: PartId;
  type: DamageType;
  /** ponto no espaço local do carro 3D (opcional: o 2D não tem) */
  point?: [number, number, number];
};

export type Insurance = "sim" | "nao" | "nao_sei";

export type Extras = { lavagem: boolean; higienizacao: boolean };

export type DamageState = {
  body: BodyType;
  damages: Damage[];
  model: string;
  year: string;
  insurance: Insurance | null;
  insurer: string;
  claim: string;
  extras: Extras;
  notes: string;
};

export const initialDamageState: DamageState = {
  body: "suv", // abre com um modelo importado; o hatch ainda é procedural
  damages: [],
  model: "",
  year: "",
  insurance: null,
  insurer: "",
  claim: "",
  extras: { lavagem: false, higienizacao: false },
  notes: "",
};

export const MAX_DAMAGES = 12;

export function buildMessage(s: DamageState, osNumber: string): string {
  const body = BODY_TYPES.find((b) => b.id === s.body)!.name;
  const lines: string[] = [];
  lines.push("Olá, Berger! Montei meu pedido pelo site.");
  lines.push(`Pré-OS: ${osNumber}`);
  lines.push("");
  const car = [s.model.trim() || "(modelo não informado)", s.year.trim()].filter(Boolean).join(" ");
  lines.push(`Carro: ${car}, ${body}`);
  if (s.insurance === "sim") {
    lines.push(`Seguro: sim${s.insurer.trim() ? `, ${s.insurer.trim()}` : ""}${s.claim.trim() ? ` (sinistro ${s.claim.trim()})` : ""}`);
  } else if (s.insurance === "nao") lines.push("Seguro: não, vou pagar direto");
  else if (s.insurance === "nao_sei") lines.push("Seguro: ainda não sei se vou acionar");
  lines.push("");
  if (s.damages.length) {
    lines.push("Onde dói:");
    for (const g of groupDamages(s)) lines.push(`• ${g.partName}: ${g.types.join(", ")}`);
  }
  const extras = [s.extras.lavagem && "lavagem", s.extras.higienizacao && "higienização interna"].filter(Boolean);
  if (extras.length) lines.push(`Aproveitar e fazer: ${extras.join(" e ")}`);
  if (s.notes.trim()) {
    lines.push("");
    lines.push(`Obs.: ${s.notes.trim()}`);
  }
  lines.push("");
  lines.push("Vou mandar as fotos em seguida.");
  return lines.join("\n");
}

export function groupDamages(s: DamageState) {
  const map = new Map<PartId, Map<DamageType, number>>();
  for (const d of s.damages) {
    const m = map.get(d.part) ?? new Map();
    m.set(d.type, (m.get(d.type) ?? 0) + 1);
    map.set(d.part, m);
  }
  return [...map.entries()].map(([part, m]) => ({
    part,
    partName: partName(part, s.body),
    types: [...m.entries()].map(([t, n]) => `${damageInfo(t).name.toLowerCase()}${n > 1 ? ` (${n} pontos)` : ""}`),
    typeIds: [...m.keys()],
  }));
}
