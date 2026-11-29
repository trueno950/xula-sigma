# Reportes y obras coherentes

Objetivo: un reporte y sus obras no pueden quedar contradiciéndose. Rama
`feat/reportes-y-obras-coherentes`, un PR. Runner: Vitest (unit + integration
contra Postgres) y Playwright.

## Specs

- **S1** — Finalizar una obra cierra su reporte como `RESUELTO` solo si el reporte ya no tiene otra obra `PLANIFICADA` o `EN_EJECUCION`. Con otra abierta, el reporte sigue `EN_ATENCION`.
- **S2** — Cuando la última obra abierta de un reporte se cancela y alguna otra obra de ese reporte ya está `FINALIZADA`, el reporte pasa a `RESUELTO`. Si ninguna está finalizada, cancelar no lo toca (comportamiento previo).
- **S3** — «Bloquear»: no se puede resolver ni rechazar (tampoco marcar duplicado) un reporte que tiene obras `PLANIFICADA` o `EN_EJECUCION`. El servidor lo rechaza con un mensaje para la operadora y el reporte no cambia.
- **S4** — Concurrencia: dos obras que se finalizan a la vez dejan el reporte `RESUELTO`; cerrar el reporte mientras se le programa una obra nunca deja una obra abierta bajo un reporte cerrado. Las dos operaciones bloquean la fila del reporte antes de decidir.
- **S5** — El detalle del reporte muestra sus obras con su estado para todos los roles, también cuando el reporte ya está cerrado. Con obras abiertas, en lugar de «Resolver» y «Rechazar» se explica que primero hay que terminar o cancelar esas obras.
- **S6** — El detalle de la obra muestra el estado actual de su reporte de origen junto al folio.

## Tasks

- [x] **T1** (S1, S2, S4 obras) cierre del reporte desde la obra — inline — commit: `e90c2a7`
- [x] **T2** (S3, S4 reporte) bloqueo de cierre con obras abiertas — inline — commit: `547e633`
- [x] **T3** (S5, S6) visibilidad del otro lado — inline — commit: `0937e1a`
- [x] **T4** E2E y suite completa — inline — commit: `67df444`

## Log

- **L1** (2026-11-28) — «Otro flujo importante que puedas verificar y mejorar»
- **L2** (2026-11-28) — Auditoría (read-only) del flujo reporte → obra → cierre. E2E existentes 23/23 en verde. Huecos confirmados en código: `cerrarReporteLigado` (`intervenciones/application/cambiarEstadoDeIntervencion.ts:63`) cierra el reporte sin mirar otras obras; `cambiarEstadoDeReporte` no consulta obras; el detalle del reporte oculta las obras si está cerrado o si el rol no administra (`app/(panel)/reportes/detalle/[id]/page.tsx:77-89`) y nunca muestra su estado; la ficha de la obra muestra solo el folio del reporte.
- **L3** (2026-11-28) — Reporte con obras abiertas: «Bloquear (Recommended)».
- **L4** (2026-11-28) — Decisión técnica: `reportes` cuenta las obras abiertas con un adaptador SQL propio sobre la tabla `intervenciones`, no importando `@/modules/intervenciones`: `intervenciones` ya depende de `reportes` y el import inverso abriría un ciclo entre los dos `index.ts`, que además exportan componentes y Server Actions. RLS sigue poniendo el límite (misma transacción). S2 es supuesto del agente: sin él, finalizar una obra y cancelar la otra dejaba el reporte abierto con el trabajo hecho.
- **L5** (2026-11-28) — Evidencia. RED observado antes de cada regla (unit, integración y página). Los dos tests de concurrencia fallan sin el `FOR UPDATE` o sin la regla y pasan con ambos. `pnpm test` con Postgres: 822 archivos, 4597 tests en verde; `pnpm check` en verde; E2E de reportes, intervenciones y programar obra 23/23. T3: la lista de obras sale de «Programar obra…» y va arriba del panel (`ListaDeObrasDelReporte`); `ProgramarObra` conserva la prop `obras`, ya sin uso desde la página. La ficha de la obra recibe el estado del reporte ya en palabras, para no depender del tipo de `reportes`.
