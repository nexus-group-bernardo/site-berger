# Berger Estética Automotiva — site

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · React Three Fiber + drei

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
| Abertura e serviços | `components/showcase/` | O carro em 3D fica preso na tela enquanto a página rola: gira na abertura (arraste) e em cada serviço a câmera vai até a peça e o reparo acontece com a rolagem. |
| Carro em 3D | `components/car/` | `story.ts`: câmera e danos de cada serviço. `paintMaterial.ts`: pintura, amassado, primer e troca de cor (GLSL). `Studio.tsx`: garagem de detalhamento escura (teto com sextavados de LED, piso quadriculado). `framing.ts`: posiciona o carro no espaço que o texto deixa livre. `CarStage.tsx`: a cena. Só desenha quando algo se move. |
| Serviços com imagens | `sections/Services.tsx`, `sections/BeforeAfter.tsx` | Substitui o 3D sem WebGL, com economia de dados, pouca memória, movimento reduzido ou falha ao carregar. |
| Seguro, contato | `sections/Insurance.tsx`, `sections/Location.tsx` | Texto e mapa do Google. |
| Carros marcantes | `sections/Hall.tsx` | Só aparece quando `site.hall` tiver fotos reais. |

O modelo tem duas versões em `public/models/`: completa (computador) e leve (telas de toque), geradas por `scripts/prepara-bmw.mjs`.
A versão anterior (polimento interativo, "Mostre onde dói", vista explodida) está no histórico da branch `main`.

## Teste visual

Com o servidor rodando e o Google Chrome instalado:

```bash
node scripts/shot-page.mjs <pasta-saida> [url]
```
