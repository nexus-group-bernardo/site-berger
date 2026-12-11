"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import Car2D from "./Car2D";
import type { Ambient } from "./Car3D";
import {
  BODY_TYPES,
  BodyType,
  DAMAGE_TYPES,
  DamageState,
  DamageType,
  Insurance,
  MAX_DAMAGES,
  PartId,
  buildMessage,
  damageInfo,
  groupDamages,
  initialDamageState,
  partName,
} from "./damageData";
import { site, whatsappLink } from "@/config/site";

const Car3D = dynamic(() => import("./Car3D"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full place-items-center">
      <span className="label animate-pulse text-steel">
        Montando o carro na cabine…
      </span>
    </div>
  ),
});

type Action =
  | {
      t: "add";
      part: PartId;
      type: DamageType;
      point?: [number, number, number];
    }
  | { t: "toggle"; part: PartId; type: DamageType }
  | { t: "remove"; id: string }
  | { t: "clear" }
  | { t: "set"; patch: Partial<DamageState> };

let uid = 0;
function reducer(s: DamageState, a: Action): DamageState {
  switch (a.t) {
    case "add":
      if (s.damages.length >= MAX_DAMAGES) return s;
      return {
        ...s,
        damages: [
          ...s.damages,
          { id: `d${++uid}`, part: a.part, type: a.type, point: a.point },
        ],
      };
    case "toggle": {
      const has = s.damages.find((d) => d.part === a.part && d.type === a.type);
      if (has) return { ...s, damages: s.damages.filter((d) => d !== has) };
      if (s.damages.length >= MAX_DAMAGES) return s;
      return {
        ...s,
        damages: [
          ...s.damages,
          { id: `d${++uid}`, part: a.part, type: a.type },
        ],
      };
    }
    case "remove":
      return { ...s, damages: s.damages.filter((d) => d.id !== a.id) };
    case "clear":
      return { ...s, damages: [] };
    case "set": {
      const next = { ...s, ...a.patch };
      // trocou a carroceria: os pontos 3D deixam de valer, a peça continua
      if (a.patch.body && a.patch.body !== s.body)
        next.damages = s.damages.map((d) => ({ ...d, point: undefined }));
      return next;
    }
  }
}

const PAINTS = [
  { name: "Preto", hex: "#111215" },
  { name: "Prata", hex: "#9a9fa6" },
  { name: "Branco", hex: "#e8e7e2" },
  { name: "Vermelho", hex: "#8f0f12" },
  { name: "Azul", hex: "#163a7a" },
  { name: "Amarelo", hex: "#f4d01c" },
];

function canRun3D() {
  try {
    const c = document.createElement("canvas");
    if (!c.getContext("webgl2")) return false;
  } catch {
    return false;
  }
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  if (nav.connection?.saveData) return false;
  if (nav.deviceMemory !== undefined && nav.deviceMemory < 4) return false;
  if (nav.hardwareConcurrency && nav.hardwareConcurrency < 4) return false;
  return true;
}

export default function DamageSection() {
  const [s, dispatch] = useReducer(reducer, initialDamageState);
  const [activeType, setActiveType] = useState<DamageType>("amassado");
  const [mode, setMode] = useState<"2d" | "3d">("2d");
  const [supports3D, setSupports3D] = useState(false);
  const [near, setNear] = useState(false);
  const [focus, setFocus] = useState<PartId | null>(null);
  const [focusNonce, setFocusNonce] = useState(0);
  const [paint, setPaint] = useState(PAINTS[1].hex);
  const [ambient, setAmbient] = useState<Ambient>("cabine");
  const [rot, setRot] = useState({ dir: 0, n: 0 });
  const [zoom, setZoom] = useState({ dir: 0, n: 0 });
  const [hover, setHover] = useState<PartId | null>(null);
  const [os, setOs] = useState("BG-········");
  const [copied, setCopied] = useState(false);
  const [announce, setAnnounce] = useState("");
  const viewerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // valor que só existe no navegador (data local): definido após a hidratação
    const d = new Date();
    const stamp = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOs(`BG-${stamp}-${Math.floor(1000 + Math.random() * 9000)}`);
  }, []);

  // 3D só é baixado quando a seção se aproxima da tela
  useEffect(() => {
    const el = viewerRef.current;
    if (!el) return;
    let checked = false;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || checked) return;
        checked = true;
        // testar WebGL2 cria um contexto: só vale a pena perto da seção
        const ok = canRun3D();
        setSupports3D(ok);
        if (ok) setMode("3d");
        setNear(true);
      },
      { rootMargin: "500px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const onPart3D = (part: PartId, point: [number, number, number]) => {
    if (s.damages.length >= MAX_DAMAGES) {
      setAnnounce(
        `Limite de ${MAX_DAMAGES} marcações. Remova alguma para marcar outra.`,
      );
      return;
    }
    dispatch({ t: "add", part, type: activeType, point });
    setFocus(part);
    setFocusNonce((n) => n + 1);
    setAnnounce(
      `${damageInfo(activeType).name} marcado em ${partName(part, s.body)}`,
    );
  };

  const onPart2D = (part: PartId) => {
    const had = s.damages.some((d) => d.part === part && d.type === activeType);
    dispatch({ t: "toggle", part, type: activeType });
    setFocus(part);
    setAnnounce(
      `${damageInfo(activeType).name} ${had ? "removido de" : "marcado em"} ${partName(part, s.body)}`,
    );
  };

  const groups = useMemo(() => groupDamages(s), [s]);
  const message = useMemo(() => buildMessage(s, os), [s, os]);
  const usedTypes = useMemo(
    () => [...new Set(s.damages.map((d) => d.type))],
    [s.damages],
  );
  const ready = s.damages.length > 0;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* sem permissão de área de transferência */
    }
  };

  return (
    <div className="space-y-8 lg:space-y-10">
      {/* o sticky do visualizador fica preso só a esta grade, sem invadir a ordem de serviço */}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-10">
        {/* ===== visualizador ===== */}
        <div className="lg:sticky lg:top-20 lg:self-start">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <div
              className="flex border border-line"
              role="group"
              aria-label="Tipo de visualização"
            >
              <button
                type="button"
                className={`px-3 py-2 font-mono text-xs uppercase tracking-wider ${mode === "3d" ? "bg-signal text-ink" : "text-chalk"}`}
                aria-pressed={mode === "3d"}
                onClick={() => setMode("3d")}
                disabled={!supports3D}
                title={
                  supports3D
                    ? undefined
                    : "Seu aparelho vai melhor com a versão 2D"
                }
              >
                3D
              </button>
              <button
                type="button"
                className={`px-3 py-2 font-mono text-xs uppercase tracking-wider ${mode === "2d" ? "bg-signal text-ink" : "text-chalk"}`}
                aria-pressed={mode === "2d"}
                onClick={() => setMode("2d")}
              >
                Planta 2D
              </button>
            </div>
            <div
              className="flex flex-wrap border border-line"
              role="group"
              aria-label="Carroceria"
            >
              {BODY_TYPES.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() =>
                    dispatch({ t: "set", patch: { body: b.id as BodyType } })
                  }
                  aria-pressed={s.body === b.id}
                  className={`px-3 py-2 text-sm ${s.body === b.id ? "bg-white/10 text-signal" : "text-chalk/80 hover:text-chalk"}`}
                >
                  {b.name}
                </button>
              ))}
            </div>
          </div>

          <div
            ref={viewerRef}
            className="relative aspect-square w-full overflow-hidden border border-line bg-ink-2 sm:aspect-[4/3] lg:max-h-[calc(100svh-13rem)]"
          >
            {mode === "3d" && supports3D ? (
              near ? (
                <Car3D
                  body={s.body}
                  damages={s.damages}
                  paint={paint}
                  ambient={ambient}
                  focus={focus}
                  focusNonce={focusNonce}
                  activeType={activeType}
                  rotateNonce={rot}
                  zoomNonce={zoom}
                  onPart={onPart3D}
                  onHover={setHover}
                />
              ) : null
            ) : (
              <div className="h-full w-full p-3 pt-9">
                <Car2D
                  body={s.body}
                  damages={s.damages}
                  focus={focus}
                  onPart={onPart2D}
                />
              </div>
            )}

            {/* HUD */}
            <div className="pointer-events-none absolute left-3 top-3">
              <div className="flex items-center gap-2">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ background: damageInfo(activeType).color }}
                />
                <span className="label text-chalk/80">
                  Marcando: {damageInfo(activeType).name}
                  {hover && mode === "3d"
                    ? ` · ${partName(hover, s.body)}`
                    : ""}
                </span>
              </div>
              {mode === "3d" && supports3D && (
                <p className="label mt-1 pl-4 text-steel sm:hidden">
                  Toque na peça · 2 dedos giram
                </p>
              )}
            </div>
            {mode === "3d" && supports3D && (
              <>
                <div className="absolute bottom-3 left-3 flex gap-1">
                  <IconBtn
                    label="Girar para a esquerda"
                    onClick={() => setRot((r) => ({ dir: 1, n: r.n + 1 }))}
                  >
                    ◀
                  </IconBtn>
                  <IconBtn
                    label="Girar para a direita"
                    onClick={() => setRot((r) => ({ dir: -1, n: r.n + 1 }))}
                  >
                    ▶
                  </IconBtn>
                  <IconBtn
                    label="Aproximar"
                    onClick={() => setZoom((z) => ({ dir: 1, n: z.n + 1 }))}
                  >
                    +
                  </IconBtn>
                  <IconBtn
                    label="Afastar"
                    onClick={() => setZoom((z) => ({ dir: -1, n: z.n + 1 }))}
                  >
                    −
                  </IconBtn>
                  <button
                    type="button"
                    onClick={() => {
                      setFocus(null);
                      setFocusNonce((n) => n + 1);
                    }}
                    className="h-9 border border-line bg-ink/80 px-3 font-mono text-[11px] uppercase tracking-wider backdrop-blur hover:border-signal"
                  >
                    Vista geral
                  </button>
                </div>
                <p className="label pointer-events-none absolute bottom-3 right-3 hidden text-right text-steel sm:block">
                  Arraste para girar · clique na peça
                </p>
              </>
            )}
          </div>

          {mode === "3d" && supports3D && (
            <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3">
              <div
                className="flex items-center gap-2"
                role="group"
                aria-label="Cor do carro"
              >
                {PAINTS.map((p) => (
                  <button
                    key={p.hex}
                    type="button"
                    aria-label={p.name}
                    title={p.name}
                    aria-pressed={paint === p.hex}
                    onClick={() => setPaint(p.hex)}
                    className={`h-6 w-6 rounded-full border ${paint === p.hex ? "border-signal ring-2 ring-signal ring-offset-2 ring-offset-ink" : "border-white/20"}`}
                    style={{ background: p.hex }}
                  />
                ))}
              </div>
              <div
                className="flex border border-line"
                role="group"
                aria-label="Ambiente"
              >
                {(["cabine", "patio", "noite"] as Ambient[]).map((a) => (
                  <button
                    key={a}
                    type="button"
                    aria-pressed={ambient === a}
                    onClick={() => setAmbient(a)}
                    className={`px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider ${ambient === a ? "bg-white/10 text-signal" : "text-chalk/70"}`}
                  >
                    {a === "cabine"
                      ? "Cabine"
                      : a === "patio"
                        ? "Pátio"
                        : "Noite"}
                  </button>
                ))}
              </div>
            </div>
          )}
          <p className="sr-only" aria-live="polite">
            {announce}
          </p>
        </div>

        {/* ===== passos ===== */}
        <div className="space-y-8">
          <Step n="1" title="O que aconteceu?">
            <div
              className="grid grid-cols-2 gap-2"
              role="radiogroup"
              aria-label="Tipo de dano"
            >
              {DAMAGE_TYPES.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  role="radio"
                  aria-checked={activeType === d.id}
                  onClick={() => setActiveType(d.id)}
                  className={`group relative border p-3 text-left transition ${activeType === d.id ? "border-signal bg-signal/[0.06]" : "border-line hover:border-steel"}`}
                >
                  <span
                    className="absolute right-3 top-3 h-2.5 w-2.5 rounded-full"
                    style={{ background: d.color }}
                  />
                  <span className="block font-semibold">{d.name}</span>
                  <span className="mt-1 block text-xs leading-snug text-steel">
                    {d.hint}
                  </span>
                </button>
              ))}
            </div>
          </Step>

          <Step
            n="2"
            title={
              mode === "3d"
                ? "Clique onde está o dano"
                : "Toque nas peças com dano"
            }
          >
            {groups.length === 0 ? (
              <p className="text-sm text-steel">
                Nenhuma peça marcada ainda. Escolha o tipo de dano e{" "}
                {mode === "3d"
                  ? "clique no ponto exato do carro"
                  : "toque na peça no desenho"}
                .
              </p>
            ) : (
              <ul className="divide-y divide-line border-y border-line">
                {s.damages.map((d) => (
                  <li key={d.id} className="flex items-center gap-3 py-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ background: damageInfo(d.type).color }}
                    />
                    <button
                      type="button"
                      className="min-w-0 flex-1 truncate text-left text-sm hover:text-signal"
                      onClick={() => {
                        setFocus(d.part);
                        setFocusNonce((n) => n + 1);
                      }}
                    >
                      {partName(d.part, s.body)}{" "}
                      <span className="text-steel">
                        · {damageInfo(d.type).name.toLowerCase()}
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Remover ${damageInfo(d.type).name} de ${partName(d.part, s.body)}`}
                      onClick={() => dispatch({ t: "remove", id: d.id })}
                      className="h-8 w-8 shrink-0 text-steel hover:text-tape"
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {s.damages.length >= MAX_DAMAGES && (
              <p className="mt-2 text-xs text-tape">
                Limite de {MAX_DAMAGES} marcações. Para mais, descreva nas
                observações.
              </p>
            )}
          </Step>

          <Step n="3" title="Qual é o carro?">
            <div className="grid grid-cols-[1fr_7rem] gap-2">
              <Field
                label="Modelo"
                value={s.model}
                onChange={(v) => dispatch({ t: "set", patch: { model: v } })}
                placeholder="ex.: Onix, Corolla, Hilux"
                autoComplete="off"
              />
              <Field
                label="Ano"
                value={s.year}
                onChange={(v) =>
                  dispatch({
                    t: "set",
                    patch: { year: v.replace(/[^0-9]/g, "").slice(0, 4) },
                  })
                }
                placeholder="2019"
                inputMode="numeric"
              />
            </div>
          </Step>

          <Step n="4" title="Vai usar o seguro?">
            <div
              className="flex flex-wrap gap-2"
              role="radiogroup"
              aria-label="Seguro"
            >
              {(
                [
                  ["sim", "Sim"],
                  ["nao", "Não, particular"],
                  ["nao_sei", "Ainda não sei"],
                ] as [Insurance, string][]
              ).map(([v, l]) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={s.insurance === v}
                  onClick={() =>
                    dispatch({ t: "set", patch: { insurance: v } })
                  }
                  className={`border px-3 py-2 text-sm ${s.insurance === v ? "border-signal text-signal" : "border-line text-chalk/80 hover:border-steel"}`}
                >
                  {l}
                </button>
              ))}
            </div>
            {s.insurance === "sim" && (
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Field
                  label="Seguradora"
                  value={s.insurer}
                  onChange={(v) =>
                    dispatch({ t: "set", patch: { insurer: v } })
                  }
                  placeholder="Nome da sua seguradora"
                />
                <Field
                  label="Nº do sinistro (se já tiver)"
                  value={s.claim}
                  onChange={(v) => dispatch({ t: "set", patch: { claim: v } })}
                  placeholder="opcional"
                />
              </div>
            )}
          </Step>

          <Step n="5" title="Aproveitar a visita?">
            <div className="flex flex-wrap gap-4">
              <Check
                label="Lavagem"
                checked={s.extras.lavagem}
                onChange={(v) =>
                  dispatch({
                    t: "set",
                    patch: { extras: { ...s.extras, lavagem: v } },
                  })
                }
              />
              <Check
                label="Higienização interna"
                checked={s.extras.higienizacao}
                onChange={(v) =>
                  dispatch({
                    t: "set",
                    patch: { extras: { ...s.extras, higienizacao: v } },
                  })
                }
              />
            </div>
            <label className="mt-3 block">
              <span className="label text-steel">Observações</span>
              <textarea
                value={s.notes}
                onChange={(e) =>
                  dispatch({
                    t: "set",
                    patch: { notes: e.target.value.slice(0, 500) },
                  })
                }
                rows={2}
                className="mt-1 w-full resize-none border border-line bg-transparent px-3 py-2 text-sm outline-none focus:border-signal"
                placeholder="Algo que a gente precisa saber?"
              />
            </label>
          </Step>
        </div>
      </div>

      {/* ===== ordem de serviço ===== */}
      <div>
        <OrderSheet s={s} os={os} groups={groups} usedTypes={usedTypes} />
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <a
            href={whatsappLink(message)}
            target="_blank"
            rel="noopener"
            aria-disabled={!ready}
            onClick={(e) => !ready && e.preventDefault()}
            className={`btn-signal ${ready ? "" : "pointer-events-auto cursor-not-allowed opacity-40"}`}
          >
            <WhatsIcon /> Enviar para a Berger no WhatsApp
          </a>
          <button
            type="button"
            className="btn-ghost"
            onClick={copy}
            disabled={!ready}
          >
            {copied ? "Copiado" : "Copiar texto"}
          </button>
          {!ready && (
            <span className="text-sm text-steel">
              Marque pelo menos uma peça para enviar.
            </span>
          )}
        </div>
        <p className="mt-3 max-w-2xl text-xs leading-relaxed text-steel">
          Isto não é orçamento. Valor e prazo só saem depois que a equipe vê as
          fotos ou o carro na oficina. O número da pré-OS serve para a gente
          achar a sua conversa.
        </p>
      </div>
    </div>
  );
}

function OrderSheet({
  s,
  os,
  groups,
  usedTypes,
}: {
  s: DamageState;
  os: string;
  groups: ReturnType<typeof groupDamages>;
  usedTypes: DamageType[];
}) {
  const body = BODY_TYPES.find((b) => b.id === s.body)!.name;
  const insurance =
    s.insurance === "sim"
      ? `Sim${s.insurer ? `, ${s.insurer}` : ""}`
      : s.insurance === "nao"
        ? "Particular"
        : s.insurance === "nao_sei"
          ? "A definir"
          : "—";
  return (
    <section
      aria-label="Resumo em formato de ordem de serviço"
      className="relative overflow-hidden border border-line bg-[#0e1013]"
    >
      <div className="hazard h-1.5 w-full" aria-hidden />
      <div className="grid gap-px bg-line sm:grid-cols-[1.2fr_1fr]">
        <div className="bg-[#0e1013] p-5">
          <div className="flex items-baseline justify-between gap-4">
            <h3 className="display text-xl sm:text-2xl">
              Pré-ordem de serviço
            </h3>
            <span className="whitespace-nowrap font-mono text-xs text-signal sm:text-sm">
              {os}
            </span>
          </div>
          <dl className="mt-4 grid grid-cols-3 gap-x-4 gap-y-3 text-sm">
            <Cell
              k="Veículo"
              v={[s.model, s.year].filter(Boolean).join(" ") || "—"}
            />
            <Cell k="Carroceria" v={body} />
            <Cell k="Seguro" v={insurance} />
          </dl>
          <table className="mt-5 w-full text-left text-sm">
            <thead>
              <tr className="label text-steel">
                <th className="pb-2 font-normal">Peça</th>
                <th className="pb-2 font-normal">Dano</th>
                <th className="hidden pb-2 font-normal sm:table-cell">
                  Serviço indicado
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70">
              {groups.length === 0 && (
                <tr>
                  <td colSpan={3} className="py-3 text-steel">
                    Aguardando marcação no carro.
                  </td>
                </tr>
              )}
              {groups.map((g) => (
                <tr key={g.part}>
                  <td className="py-2 pr-3">{g.partName}</td>
                  <td className="py-2 pr-3 text-chalk/80">
                    {g.types.join(", ")}
                  </td>
                  <td className="hidden py-2 text-steel sm:table-cell">
                    {[
                      ...new Set(g.typeIds.map((t) => damageInfo(t).service)),
                    ].join(" / ")}
                  </td>
                </tr>
              ))}
              {(s.extras.lavagem || s.extras.higienizacao) && (
                <tr>
                  <td className="py-2 pr-3">Extras</td>
                  <td className="py-2 text-chalk/80" colSpan={2}>
                    {[
                      s.extras.lavagem && "Lavagem",
                      s.extras.higienizacao && "Higienização interna",
                    ]
                      .filter(Boolean)
                      .join(" + ")}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="bg-[#0e1013] p-5">
          <h4 className="label text-signal">Fotos para mandar junto</h4>
          {usedTypes.length === 0 ? (
            <p className="mt-3 text-sm text-steel">
              Ao marcar um dano, aparece aqui como fotografar cada um.
            </p>
          ) : (
            <div className="mt-3 space-y-4">
              {usedTypes.map((t) => {
                const info = damageInfo(t);
                return (
                  <div key={t}>
                    <div className="flex items-center gap-2 text-sm font-semibold">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ background: info.color }}
                      />
                      {info.name}
                    </div>
                    <ol className="mt-1 space-y-1 pl-4 text-sm text-chalk/75">
                      {info.photos.map((p, i) => (
                        <li key={i} className="list-decimal">
                          {p}
                        </li>
                      ))}
                    </ol>
                  </div>
                );
              })}
              <p className="text-xs text-steel">
                Dica geral: fotografe com luz de dia, sem sol direto na peça, e
                inclua a placa em pelo menos uma foto.
              </p>
              {s.insurance === "sim" && (
                <p className="text-xs text-steel">
                  Com seguro: tenha à mão o número do sinistro e siga também o
                  que a sua seguradora pedir.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-line px-5 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-steel">
        <span>{site.name}</span>
        <span>{site.whatsapp.display}</span>
      </div>
    </section>
  );
}

function Cell({ k, v }: { k: string; v: string }) {
  return (
    <div className="min-w-0">
      <dt className="label text-steel">{k}</dt>
      <dd className="mt-0.5 truncate">{v}</dd>
    </div>
  );
}

function Step({
  n,
  title,
  children,
}: {
  n: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset>
      <legend className="mb-3 flex items-baseline gap-3">
        <span className="font-mono text-xs text-signal">
          {n.padStart(2, "0")}
        </span>
        <span className="text-lg font-semibold">{title}</span>
      </legend>
      {children}
    </fieldset>
  );
}

function Field({
  label,
  value,
  onChange,
  ...rest
}: { label: string; value: string; onChange: (v: string) => void } & Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "onChange" | "value"
>) {
  return (
    <label className="block">
      <span className="label text-steel">{label}</span>
      <input
        {...rest}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full border border-line bg-transparent px-3 py-2 text-sm outline-none placeholder:text-steel/60 focus:border-signal"
      />
    </label>
  );
}

function Check({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 accent-[#f4d01c]"
      />
      {label}
    </label>
  );
}

function IconBtn({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="grid h-9 w-9 place-items-center border border-line bg-ink/80 text-sm backdrop-blur hover:border-signal"
    >
      {children}
    </button>
  );
}

export function WhatsIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      aria-hidden
      fill="currentColor"
    >
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3Z" />
    </svg>
  );
}
