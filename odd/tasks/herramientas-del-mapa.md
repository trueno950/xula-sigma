# Herramientas del mapa operativo

Objetivo: las 8 opciones viables de Leaflet dentro del mapa operativo. Rama
`feat/herramientas-del-mapa`, sale de `feat/mapa-mas-grande` (PR #171): se
rebasa sobre `main` cuando #171 se fusione, antes de abrir su PR
(`ask-on-risk`). Runner: Vitest (unit) y Playwright.

## Specs

- **S1** — «Pantalla completa»: un botón pone el mapa a pantalla entera con la función del navegador y otro lo saca.
- **S2** — «Escala»: el mapa muestra su escala en metros.
- **S3** — «Mi ubicación»: en el teléfono la cuadrilla ve dónde está respecto a los reportes. Si el navegador niega o no puede, lo dice con un aviso y el mapa sigue igual.
- **S4** — «Nombres siempre visibles»: leer el nombre de la calle sin abrir el pin, como capa que se enciende y apaga.
- **S5** — «Capas que se encienden y apagan»: pines, mapa de calor y nombres se prenden y apagan por separado.
- **S6** — «Mapa de calor»: ver dónde se concentran los reportes. Dependencia nueva `leaflet.heat`, justificada en el PR.
- **S7** — «Medir»: medir distancias y áreas sobre el mapa, en metros y metros cuadrados. Sin complemento.
- **S8** — «Imprimir»: imprimir el mapa con sus pines con el `print` del navegador y una hoja de estilo, sin complemento.

Fuera de alcance (L2): líneas y polígonos de calles o colonias, zonas dibujables, rutas, MarkerCluster y línea de tiempo.

## Tasks

- [x] **T1** (S1, S2) pantalla completa y escala — inline
- [x] **T2** (S3) mi ubicación — inline
- [x] **T3** (S4, S5, S6) capas: pines, nombres y calor — inline
- [x] **T4** (S7) medir — inline
- [x] **T5** (S8) imprimir — inline
- [x] **T6** E2E y suite completa — inline

## Log

- **L1** (2026-11-30) — «implementa todos»
- **L2** (2026-11-30) — Alcance elegido: «Las 8 viables ya (Recommended)». Lo que pide datos nuevos (geometría de calles o zonas) o servicios externos queda como trabajo aparte.
- **L3** (2026-11-30) — Dependencia: `leaflet.heat` 1.0.1 (BSD-2-Clause, mismo mantenedor que Leaflet, publicada con firma de GitHub Actions). Se descartó la 0.2.0 (2015): exige un `L` global. La 1.0.1 exporta `HeatLayer` y se importa al prender la capa. Sus tipos extienden la `Layer` genérica de Leaflet 2, así que `calorLeaflet.ts` la convierte a `CapaDeCalor`; el E2E la prende y la apaga.
- **L4** (2026-11-30) — Evidencia: unitarias de `mapa-operativo` 304/304; `pnpm check` sin hallazgos; E2E `mapa-herramientas` 7/7 y los otros tres specs del mapa en verde. La barra va en `z-[1001]` porque la leyenda tapaba el menú de capas (lo encontró el E2E). La lectura de la medida va arriba al centro: abajo quedaba fuera de la vista.
