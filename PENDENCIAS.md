# Pendências — Site Berger Estética Automotiva

Tudo abaixo está vazio de propósito: nada foi inventado. Cada item tem um lugar
pronto em `src/config/site.ts`; ao preencher, o site mostra o trecho sozinho.

## Do cliente (conteúdo)

| # | O quê | Onde preencher | Enquanto isso |
|---|-------|----------------|---------------|
| 1 | **Logo oficial** em SVG ou PNG com fundo transparente (as imagens recebidas eram capturas de tela) | `public/brand/` + `site.logo` | Assinatura tipográfica provisória "BERGER" |
| 2 | **Fotos reais por serviço** (martelinho, arranhões, espelhamento, lavagem, higienização) | `public/fotos/` + `site.servicePhotos` | Ilustrações técnicas desenhadas em SVG |
| 3 | **Carros marcantes** que passaram pela oficina (fotos reais + o que foi feito) | `site.hall` | Seção escondida |
| 4 | **Seguradoras atendidas** (nomes confirmados e, se houver, logos autorizados) | `site.insurers` | Texto "pergunte pela sua seguradora" |
| 5 | **Horário de funcionamento** | `site.hours` | Não aparece no site nem no schema |
| 6 | **CEP** | `site.address.postalCode` | Fora do schema |
| 7 | **Coordenadas exatas** (lat/lng) | `site.address.geo` | Rota usa o endereço em texto |
| 8 | **Domínio** definitivo | variável `NEXT_PUBLIC_SITE_URL` na Vercel | `https://site-berger.vercel.app` |
| 9 | **Revisão dos textos** dos serviços, do "dia do seu carro" e do caminho do seguro, para garantir que descrevem o processo real da Berger | `src/config/site.ts`, `DayAtBerger.tsx`, `Insurance.tsx` | Textos genéricos, sem prazos, preços ou garantias |
| 10 | Imagem para compartilhamento (Open Graph, 1200×630) — depende da logo e de foto real | `src/app/opengraph-image.*` | Sem imagem de prévia |

## Técnicas

- **Deploy na Vercel**: projeto pronto (`npm run build` passa), mas não foi publicado. Falta conectar o repositório na Vercel e definir `NEXT_PUBLIC_SITE_URL`.
- **Google Business Profile**: conferir se nome, endereço e telefone batem exatamente com o site (SEO local).
- `@react-three/fiber` emite um aviso de console "THREE.Clock deprecated" (interno da biblioteca). Some quando a biblioteca atualizar.

## Modelo 3D — origem e licença

**SUV: modelo importado** (`public/models/suv.glb`, 0,9 MB)
- Origem: "Audi RS Q8 2020 free 3D model", autor BlueLime-3D, CGTrader
  (arquivo `Audi RS Q8 2019.fbx`, baixado em 04/12/2026 pelo Bernardo).
- Licença: modelo gratuito da CGTrader. **Conferir o texto da licença na página
  do modelo** (se permite uso comercial e se exige crédito ao autor; se exigir,
  colocar o crédito no rodapé).
- Alterações feitas: removidos todos os emblemas e escritas da marca (anéis da
  grade, da tampa e das calotas, "RS" e "RS Q8"); malha reduzida de 2,5 milhões
  para 280 mil triângulos; reorientado e exportado em GLB com Draco.
- **Atenção (decisão do cliente):** sem os emblemas, o desenho da carroceria
  continua sendo de um carro real de uma montadora (desenho industrial
  protegido). A escolha de usar foi do responsável pelo site, ciente disso.
  Para trocar, basta substituir o arquivo e ajustar `classify` em
  `src/components/damage/carModels.ts`.

**Sedã: modelo importado** (`public/models/sedan.glb`, 0,9 MB)
- Origem: "Audi RS5 Coupe 2020", CGTrader (arquivo `Audi+RS5+Coupe+2020+CGT.fbx`,
  baixado em 04/12/2026 pelo Bernardo). **Anotar o autor e conferir a licença
  na página do modelo.**
- É um cupê de 2 portas: atrás da porta a peça é a "lateral traseira".
- Alterações: removidos os anéis da grade e da tampa, o "RS" da grade, o "RS5"
  traseiro e o emblema lateral; malha reduzida para 300 mil triângulos.

**Picape: modelo importado** (`public/models/picape.glb`, 0,35 MB)
- Origem: "lowpoly Nissan Frontier 2016 V1" (arquivo
  `lowpoly++Nissan+Frontier+2016_V1.fbx`, baixado em 04/12/2026 pelo Bernardo).
  **Anotar o site, o autor e conferir a licença.**
- Alterações: removidos os emblemas da grade, da tampa da caçamba e das 4 rodas;
  removido o interior (bancos e painel). O arquivo veio sem texturas, então os
  materiais (farol, grade, lanterna, cromado) foram definidos à mão.

A mesma observação do SUV vale para os dois: sem emblemas, o desenho continua
sendo de carros reais (Audi e Nissan), por decisão do responsável pelo site.
Preparo reproduzível: `scripts/blender/prepara-modelo.py` (sedã e picape) e
`scripts/blender/prepara-suv.py`.

**Hatch: carro gerado em código** (`src/components/damage/carGeometry.ts`),
superfície paramétrica, sem licença nem atribuição. Quando chegar um modelo de
hatch, entra em `CAR_MODELS` pelo mesmo processo. O procedural também aparece
por um instante enquanto um modelo carrega.

As ilustrações dos serviços e a silhueta do carro da narrativa foram desenhadas
em código para este site.
