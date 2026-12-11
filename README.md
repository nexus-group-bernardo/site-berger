# Berger Estética Automotiva — site

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · React Three Fiber + drei · GLSL · GSAP ScrollTrigger · Lenis

## Rodar

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
```

## Onde mexer

- **Dados da empresa**: `src/config/site.ts` (telefone, endereço, serviços, fotos, seguradoras, horários). O que está vazio está listado em `PENDENCIAS.md`.
- **Seções**: `src/app/page.tsx` monta a página na ordem.

## Peças principais

| Seção | Arquivos | Como funciona |
|---|---|---|
| Abertura (porta amassada) | `components/hero/` | WebGL puro. Amassados são gaussianas no mapa de altura; tocar solta uma mola. Só redesenha enquanto há movimento. |
| Polimento | `components/polish/` | WebGL puro (sem three.js). Grade de polimento → textura; o shader decide riscos, névoa, hologramas e nitidez do reflexo. Riscos têm profundidade. Politriz, partículas, som sintetizado (opcional), cor da pintura, teclado. Fallback 2D sem WebGL. |
| Mostre onde dói | `components/damage/` | 3D (R3F, carregado só perto da seção e só em aparelho capaz) com modelos importados em sedã, SUV e picape (`carModels.ts`, GLB + Draco em `public/`, preparo em `scripts/blender/`) e carro procedural no hatch, peças clicáveis, dano no shader (amassado afunda a malha, arranhão, sem brilho, trinca), câmera que aproxima, cor e ambiente. Planta 2D em SVG acessível. Pré-OS e mensagem pronta para o WhatsApp. |
| Um dia na Berger | `sections/DayAtBerger.tsx` | ScrollTrigger com a luz mudando por etapa. Com movimento reduzido vira lista. |
| Vista explodida | `sections/Exploded.tsx` | Camadas da pintura do para-choque em CSS 3D, separadas pelo scroll. |

## Rolagem e toque

- No celular, arrastar no polimento e no 3D não trava a página: `touch-action: pan-y`. No polimento há o botão "Travar tela p/ polir"; no 3D, 1 dedo rola a página e 2 dedos giram. A roda do mouse nunca dá zoom no 3D.
- `prefers-reduced-motion`: sem Lenis, narrativas estáticas, sem partículas.

## Testes visuais

Scripts Playwright em `scripts/` (servidor rodando em `:3210` ou passe a URL como 2º argumento):

```bash
node scripts/shot-polish.mjs  <pasta-saida> [url]
node scripts/shot-damage.mjs  <pasta-saida> [url]
node scripts/shot-page.mjs    <pasta-saida> [url]
node scripts/check-a11y.mjs   <pasta-saida> [url]
```
