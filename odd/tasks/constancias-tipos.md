# Constancias: cuatro tipos nuevos y formato oficial

Objetivo: emitir constancias de residencia, origen, bajos recursos y dependencia
económica además de la de vecindad, con un formato de hoja oficial mejor.
Rama `feat/constancias-tipos`. Entrega: `ask-on-risk`. Runner: Vitest (`unit` e
`integration`) y Playwright.

## Specs

- **S1** — «Vale ahora enfócate en mejorar constancias actualmente solo tenemos
  uno y es un formato feo».
- **S2** — Tipos elegidos: «Residencia, Origen, Bajos recursos, Dependencia
  económica», además de `VECINDAD`. Cada uno con su prefijo de folio, su
  plantilla y sus datos propios; el consecutivo es por tipo, como ya lo lleva
  `folios_de_documentos`.
- **S3** — Formato «feo» → hoja oficial: encabezado con escudo y municipio,
  folio visible, «A quien corresponda», cuerpo por tipo, lugar y fecha de
  expedición, «Atentamente», firma, espacio para sello y pie con QR. Negritas
  reales (Helvetica-Bold).
- **S4** — Las constancias ya emitidas se siguen viendo con su plantilla
  (`vecindad-v1`): el snapshot viejo y su versión no cambian.
- **S5** — Datos por tipo (supuestos, el padrón no tiene nacimiento ni
  parentesco):
  - Residencia y vecindad: titular y domicilio vigente.
  - Origen: localidad y fecha de nacimiento, capturadas al emitir.
  - Bajos recursos: el fin, categoría cerrada (regla 9), sin montos.
  - Dependencia económica: segunda persona del padrón (dependiente) y
    parentesco, categoría cerrada.
  - Todos exigen residencia vigente del titular, como hoy.
- **S6** — La vista previa antes de emitir y el PDF dicen el mismo texto: la
  redacción vive en un solo lugar.
- **S7** — El tipo se ve en el listado, el detalle y la validación pública.
- **S8** — Los formularios siguen funcionando sin JavaScript.

## Tasks

| ID | Specs | Ruta | Estado | Commit |
|---|---|---|---|---|
| T1 | S2 | inline | hecho | 1299f61 |
| T2 | S5, S6 | inline | hecho | 1299f61 |
| T3 | S3, S4 | inline | hecho | 1299f61 |
| T4 | S2, S5 | inline | hecho | f46dbd2 |
| T5 | S5-S8 | inline | hecho | f46dbd2 |
| T6 | S1-S8 | inline | hecho | ver L7 |

- T1: dominio (tipos, prefijos, versiones, etiquetas, catálogos de fin y
  parentesco) y migración 0028 que amplía los dos CHECK. Risk: item 1.
- T2: snapshot con `detalle` opcional por tipo y redacción compartida.
- T3: plantilla PDF v2 común a los cinco tipos; `emitidaEn` llega al render.
- T4: `emitirConstancia` y su acción reciben tipo y detalle.
- T5: pantalla de emisión con selector de tipo y campos; tipo en listado,
  detalle y validación.
- T6: E2E y datos de ejemplo.

## Log

- **L1** (2026-12-01) — «Vale ahora enfócate en mejorar constancias
  actualmente solo tenemos uno y es un formato feo».
- **L2** — Respuesta a qué tipos agregar: «Residencia, Origen, Bajos recursos,
  Dependencia económica».
- **L3** — Muestra del PDF actual: sin encabezado institucional, sin fecha de
  expedición, sin sello, `fontWeight: 700` no pone negrita en Helvetica.
- **L4** — Mapa: tipo fijo en `emitirConstancia.ts:83`; CHECK en
  `drizzle/0008_constancias.sql:24,37`; contador ya por tipo; padrón sin
  nacimiento ni parentesco; `HojaDeConstancia.tsx` duplica el texto del PDF.
- **L5** — T1-T3 en un solo commit: el pre-commit corre `tsc` sobre todo el
  árbol y la migración sola dejaba el registro de plantillas a medias.
  0028 aplicada a `xula_dev`; los dos CHECK quedaron con los cinco tipos.
- **L6** — T4-T5: 3986 unitarios en verde, `pnpm check` limpio. Sin
  JavaScript la vista previa muestra huecos marcados para lo no capturado.
  Las constancias `vecindad-v1` se ven en pantalla con la redacción nueva y
  se imprimen con la vieja; no hay emitidas reales (el piloto sigue
  pendiente).
- **L7** — T6: E2E `constanciasTipos.spec.ts` (origen con PDF, bajos
  recursos sin fin, dependencia con búsqueda) y 25/25 E2E de constancias en
  verde. Hallazgos que corrigió: `CampoDeLista` ponía `required` y el
  navegador frenaba el envío en su idioma (S8); `ayuntamientos.nombre` puede
  traer «H. Ayuntamiento de …, Yucatán» y el membrete lo repetía
  (`nombresDelMunicipio`); `xula_test` no tenía la 0028 y se migró a mano.
  Datos de ejemplo en `xula_dev`: no sembrados, se emiten desde la pantalla.
