# Pendências — Site Berger Estética Automotiva

Tudo abaixo está vazio de propósito: nada foi inventado. Cada item tem um lugar
pronto em `src/config/site.ts`; ao preencher, o site mostra o trecho sozinho.

## Do cliente (conteúdo)

| # | O quê | Onde preencher | Enquanto isso |
|---|-------|----------------|---------------|
| 1 | **Logo oficial em SVG** (a atual foi recortada de uma captura de tela; serve para o site, não para ampliar) | `public/brand/` + `site.logo` | PNG com fundo transparente |
| 2 | **Fotos reais de antes e depois** por serviço, no mesmo ângulo, 4:3 | `public/servicos/` + `services` | Simulações em 3D, com aviso na página |
| 3 | **Carros marcantes** que passaram pela oficina (fotos reais + o que foi feito) | `site.hall` | Seção escondida |
| 4 | **Seguradoras atendidas: A LISTA ATUAL É EXEMPLO, não foi confirmada.** Trocar pela lista real antes de publicar e confirmar a autorização de uso dos logos | `public/seguradoras/` + `site.insurers` | 7 seguradoras conhecidas, só para o layout |
| 5 | **Horário de funcionamento** | `site.hours` | Não aparece no site nem no schema |
| 6 | **CEP** | `site.address.postalCode` | Fora do schema |
| 7 | **Coordenadas exatas** (lat/lng) | `site.address.geo` | Rota usa o endereço em texto |
| 8 | **Domínio** definitivo | variável `NEXT_PUBLIC_SITE_URL` na Vercel | `https://site-berger.vercel.app` |
| 9 | **Revisão dos textos** dos serviços e dos passos do seguro | `src/config/site.ts`, `Insurance.tsx` | Textos curtos, sem prazos, preços ou garantias |

## Técnicas

- **Deploy na Vercel**: projeto pronto (`npm run build` passa), mas não foi publicado. Falta conectar o repositório na Vercel e definir `NEXT_PUBLIC_SITE_URL`.
- **Google Business Profile**: conferir se nome, endereço e telefone batem exatamente com o site (SEO local).
- `@react-three/fiber` emite um aviso de console "THREE.Clock deprecated" (interno da biblioteca). Some quando a biblioteca atualizar.

## Modelo 3D: origem e licença

**BMW M3 Competition G80** (`public/models/m3.glb`, 2 MB, e `m3-leve.glb`, 1 MB)
- Origem: [Sketchfab, autor SLBofficial](https://sketchfab.com/3d-models/bmw-m3-competition-g80-0550ac4d2a3846b3bb75370eb8ef84c1), baixado em 11/12/2026.
- Licença: CC BY 4.0 (gravada no próprio arquivo). Permite uso comercial com
  crédito ao autor. **O crédito está na página `/creditos`, com link no rodapé, e não pode sair** enquanto o
  modelo ou as imagens feitas com ele estiverem no site.
- Alterações: interior removido, materiais trocados, malha reduzida de 1,6 milhão
  para 750 mil triângulos (275 mil na versão leve), exportado com Draco. Preparo: `scripts/prepara-bmw.mjs`.
- **Atenção (decisão do responsável pelo site):** os emblemas da BMW foram mantidos.
  A licença cobre o arquivo 3D, não a marca nem o desenho do carro, que são da BMW.
- As imagens de `public/hero/`, `public/servicos/` e `src/app/opengraph-image.png`
  foram renderizadas a partir deste modelo.
