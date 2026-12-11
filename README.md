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
| Abertura | `components/hero/` | Carro em 3D (R3F) que gira com o mouse e a rolagem e troca de cor. Entra depois do texto; sem WebGL, com economia de dados ou movimento reduzido fica a imagem de `public/hero/`. |
| Serviços | `sections/Services.tsx`, `sections/BeforeAfter.tsx` | Três serviços com comparador de arrastar. As imagens de `public/servicos/` são simulações em 3D. |
| Seguro, contato | `sections/Insurance.tsx`, `sections/Location.tsx` | Texto e mapa do Google. |
| Carros marcantes | `sections/Hall.tsx` | Só aparece quando `site.hall` tiver fotos reais. |

O carro usa `components/damage/` (modelo importado e shader de pintura e dano).
A versão anterior (polimento interativo, "Mostre onde dói", vista explodida) está no histórico da branch `main`.

## Teste visual

Com o servidor rodando e o Google Chrome instalado:

```bash
node scripts/shot-page.mjs <pasta-saida> [url]
```
