# Persona de baja y fusión coherentes

Objetivo: una persona dada de baja o fusionada no queda contradiciéndose con
sus residencias, la ficha ni las acciones que se le ofrecen. Rama
`feat/persona-de-baja-coherente`, un PR (`ask-on-risk`). Runner: Vitest (unit +
integration contra Postgres) y Playwright.

## Specs

- **S1** — «Cerrarla en la baja (Recommended)»: dar de baja a una persona cierra, en la misma transacción, su residencia abierta (de todas sus identidades de fusión) con la fecha de la baja. El historial se conserva, deja de contar como residente y el domicilio se puede dar de baja.
- **S2** — No se registra una mudanza de una persona dada de baja: el servidor la rechaza con un mensaje para la operadora y no abre residencia.
- **S3** — La ficha de una persona dada de baja lo dice, con la fecha, y no ofrece emitir constancia, registrar mudanza, corregir, dar de baja ni fusionar. Una segunda baja no reescribe la fecha.
- **S4** — Supuesto del agente: fusionar ya no promete algo que no hace. Si la persona que se conserva no tiene CURP y la elegida sí, la CURP pasa a la que se conserva; si las dos tienen CURP distintas, la fusión se rechaza con un mensaje.
- **S5** — No se fusiona con una persona dada de baja, ni a una persona dada de baja: el servidor lo rechaza aunque el POST se arme a mano.
- **S6** — Concurrencia: la baja, la fusión, la emisión de constancia y la mudanza bloquean la fila de la persona antes de decidir, y la emisión y la mudanza vuelven a mirar la baja dentro de su transacción. Una baja simultánea nunca deja una constancia nueva ni una residencia abierta a nombre de una persona de baja.

## Tasks

- [x] **T1** (S1, S3 idempotencia) la baja cierra la residencia — inline — commit: `4292566`
- [x] **T2** (S2, S6 baja y mudanza) mudanza rechaza persona de baja, lock de persona — inline — commit: `bd33403`
- [x] **T3** (S3) ficha de persona de baja — inline — commit: `4f06776`
- [x] **T4** (S4, S5, S6 fusión) fusión coherente — inline — commit: `fc33230`
- [x] **T5** (S6) bloqueo de la fila de persona — inline — commit: `34e120c`
- [x] **T6** E2E y suite completa — inline — sin commit propio (verificación)

## Log

- **L1** (2026-11-29) — «Otro flujo que podamos mejorar»
- **L2** (2026-11-29) — Auditoría read-only del ciclo de vida de una persona entre módulos (padrón ↔ territorio/constancias/reportes). Confirmado en código: `darDeBajaPersona` solo llama a `marcarBaja` (`padron/application/darDeBajaPersona.ts:28`); `terminalDe` no mira `bajaEn` (`territorio/infrastructure/lectorDePersonasPorPadron.ts:28-31`); `FusionarPersonas.tsx:70-72` promete fusionar la CURP y `fusionarSql` no la copia; ningún camino bloquea `personas`. Ya correcto: emitir constancia y registrar reporte rechazan bajas, fusión colapsa residencias, snapshot de la constancia inmutable.
- **L3** (2026-11-29) — Residencia abierta al dar de baja: «Cerrarla en la baja (Recommended)».
- **L4** (2026-11-29) — Decisión técnica (corregida en L5). Fuera de alcance: reportante en el detalle del reporte (la UI no captura reportante), listado de constancias por persona.
- **L5** (2026-11-29) — L4 contradecía la decisión de producto del padrón (Engram `architecture/padron-decisiones-producto`): `padron` no escribe en tablas de otros módulos. Nueva ruta: `padron` expone `bajaDePersonaEnTransaccion(tx, …)` y `territorio` -que ya depende de `padron`- orquesta `darDeBajaPersonaDelPadron`: baja + `cerrarAbiertas` en un solo `withTenant`. El formulario y su acción pasan a `territorio/ui` y la ficha los recibe como slot de `AdministrarPersona`. Fuera de alcance: reportante en el detalle del reporte (la UI no lo captura), listado de constancias por persona.
- **L6** (2026-11-29) — T1: RED de integración (S1 x2, S3); mutación sin `cerrarAbiertas` hace fallar los dos de S1. `fechaCivilEnMerida` nueva en `shared/lib/fecha` (la residencia guarda fecha civil). Unit de padrón/territorio/ficha 1158 en verde, `pnpm reglas` y dependency-cruiser en verde.
- **L7** (2026-11-29) — T2: la mudanza lee y bloquea a la persona dentro de su transacción (`PersonasParaEscribir` → `personaParaEscribirEnTransaccion` de `padron`), antes que el domicilio; la baja usa el mismo `bloquearPorId`. Lock `FOR NO KEY UPDATE`, no `FOR UPDATE`: con `FOR UPDATE` la mudanza esperaba al `KEY SHARE` que toma cualquier INSERT por `residencias_persona_tenant_fk` (visto en `pg_stat_activity`), y cambiaba el desenlace de `mudanzas.concurrencia`. RED de integración de S2 y del borde de la acción. Unit + integración de padrón/territorio en verde (278 integración), `pnpm check` en verde.
- **L8** (2026-11-29) — Revisión RDD de `main..bd33403` (lineage `review-136e7cb6cf394484`, lentes resilience y reliability): aprobada y acusada, autoridad quemada. Advertencias no bloqueantes: (1) la baja con identidades fusionadas sin prueba → agregada y verificada por mutación; (2) carrera baja vs mudanza sin prueba → T5; (3)/(4) personas dadas de baja antes de este cambio conservan la residencia abierta y la segunda baja ya no la cierra → pendiente de decisión del usuario (backfill).
- **L9** (2026-11-29) — T3: la ficha de una persona de baja muestra `AvisoDePersonaDeBaja` con la fecha, conserva el historial y no ofrece emitir, mudanza ni «Administrar» (`puedeActuar` falso con `bajaEn`). RED de página observado (2 tests).
- **L10** (2026-11-29) — T4: la fusión bloquea las dos filas en orden de id (dos fusiones cruzadas no se esperan entre sí), rechaza si alguna está de baja (`PersonaDadaDeBajaError` con mensaje de fusión) o si las dos tienen CURP distintas (`CurpsDistintasError`), y traslada la CURP a la ganadora que no tenía (`trasladarCurpSql`: primero vacía la perdedora por el índice único no diferible). Texto de `FusionarPersonas` corregido. RED de integración (4) y del borde (2) observados.
- **L11** (2026-11-29) — T5: `emitirConstancia` bloquea al titular con el `tx` de la emisión (`LecturaDeTitularesParaEmitir.bloquear` → `personaParaEscribirEnTransaccion`) y vuelve a mirar la baja antes de tomar folio. Carreras con Postgres real: emisión vs baja (`emisionConBajaConcurrente`) y mudanza vs baja (`bajaYMudanzaConcurrentes`, advertencia 2 de L8). RED de la emisión observado; mutación que quita `FOR NO KEY UPDATE` de `bloquearPorId` hace fallar las dos carreras.
- **L12** (2026-11-29) — Revisión RDD de `bd33403..34e120c` (lineage `review-1c0041d9d51e3618`): aprobada y acusada, autoridad quemada. Advertencias no bloqueantes: el orden de locks de la fusión es por id de entrada y el lock cae en el terminal (con ids ya fusionados puede invertirse; Postgres aborta una por deadlock, sin corrupción) → comentario corregido, sin cambio de código; la fusión concurrente no tiene prueba propia; `bloquear` nulo en la emisión sin prueba; la carrera de emisión usa temporizador de 300 ms como las existentes.
- **L13** (2026-11-29) — T6: `pnpm test` con Postgres 831 archivos / 4616 tests en verde; `pnpm check` en verde; E2E de padrón, mudanza y constancias 46/46. Push y PR sin autorizar.
- **L14** (2026-11-29) — «aun no estamos operando por lo que no es necesario yo creo no importa is se pierden». Sin backfill: las bajas anteriores al cambio que conserven una residencia abierta no se corrigen (advertencias 3/4 de L8 cerradas por decisión del usuario).
