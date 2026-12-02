# Flotilla: vehículos, choferes y bitácora de viajes

Objetivo: registrar los vehículos del ayuntamiento, sus choferes y cada viaje
con su kilometraje, como base del control de combustible posterior. Rama
`feat/flotilla`. Entrega: `ask-on-risk`. Runner: Vitest (`unit` e
`integration`) y Playwright. Scope de commits: `operacion` (Fase 5).

## Specs

- **S1** — Origen: «Hoy en día algo muy usado el el ayuntamiento son los
  viajes de relaciona con la administración de los vehículos y el manejo de
  la gasolina que muchas veces se roba». Se adelanta «viajes y flotilla» de la
  Fase 5 antes que la Fase 4 («Si»). El combustible queda **fuera** de este
  trabajo: entra después, sobre el kilometraje que esto registra.
- **S2** — Chofer: «Catálogo propio (Recomendado)»: lista de choferes del
  municipio, sin cuenta en el sistema ni registro en el padrón.
- **S3** — Vehículos (supuesto en los campos): número económico (único entre
  los activos del municipio), placas, descripción corta (marca y modelo),
  tipo en categoría cerrada y odómetro inicial en km. Alta, corrección y baja
  lógica. Los administra `ADMIN_MUNICIPAL`.
- **S4** — Choferes (supuesto en los campos): nombre y vencimiento de licencia
  opcional. Alta, corrección y baja lógica. Los administra `ADMIN_MUNICIPAL`.
- **S5** — Viaje: salida (vehículo, chofer, fecha y hora, km de salida,
  destino y motivo) y regreso (km de llegada y hora). Lo captura quien puede
  escribir (`OPERADOR` y `ADMIN_MUNICIPAL`). El motivo es categoría cerrada
  (regla 9); el destino es texto corto sin datos de personas (supuesto). La
  hora de salida y la de regreso las pone el servidor al capturar, no se
  escriben (supuesto: nadie anota una hora que no fue).
- **S6** — Reglas del odómetro: el km de salida no puede ser menor que el
  último km conocido del vehículo, y el de llegada no puede ser menor que el de
  salida. Un vehículo no tiene dos viajes abiertos a la vez. Un vehículo o
  chofer de baja no sale de viaje.
- **S7** — Listado de viajes con filtros (vehículo, chofer, abiertos o
  cerrados, rango de fechas) y km recorridos por viaje; ficha del vehículo con
  sus últimos viajes y los km del mes.
- **S8** — Tres tablas nuevas con `ayuntamiento_id`, RLS y su test de
  aislamiento; cada escritura deja traza en `bitacora`; un id de otro
  municipio responde 404; los formularios funcionan sin JavaScript.

## Tasks

| ID | Specs | Ruta | Estado | Commit |
|---|---|---|---|---|
| T1 | S3-S6, S8 | inline | hecho | 3224411 |
| T2 | S2-S4, S8 | inline | hecho | 3224411 |
| T3 | S5, S6, S8 | inline | hecho | c2ff484 |
| T4 | S7, S8 | inline | hecho | ver L5 |

- T1: módulo `flotilla` con sus cuatro capas, dominio (tipos, motivos, reglas
  del odómetro), migración 0029 con tres tablas y tests de aislamiento.
  Risk: item 2 (políticas RLS nuevas).
- T2: casos de uso y pantallas de vehículos y choferes; permiso y entrada en
  la navegación.
- T3: casos de uso y pantallas de salida y regreso de un viaje.
- T4: listado de viajes con filtros, ficha del vehículo, E2E y filas en la
  tabla de formularios nativos de `AGENTS.md`.

Ruta inline en las cuatro: dependen una de otra, no hay unidades paralelas.

## Log

- **L1** (2026-12-01) — «Hoy en día algo muy usado el el ayuntamiento son los
  viajes de relaciona con la administración de los vehículos y el manejo de
  la gasolina que muchas veces se roba». A «¿arranco con viajes y flotilla
  antes que la Fase 4?»: «Si». A quién es el chofer: «Catálogo propio
  (Recomendado)».
- **L2** — Mapa del explorador: plantilla en
  `docs/architecture/module-template.md:214-224`; tablas en
  `infrastructure/esquema.ts` (`drizzle.config.ts:31`); última migración
  `0028`; FORCE RLS y GRANT se escriben a mano; `esquema.isolation.test.ts`
  descubre tablas solo; permisos en `src/shared/auth/roles.ts`; navegación en
  `src/shared/ui/modulosDelPanel.ts`; `flotilla` no está en el enum de
  commitlint, se usa `operacion`.
- **L3** — T1 y T2 en un solo commit: `pnpm reglas` exige las cuatro capas
  de un módulo nuevo, y el dominio con la migración sola dejaba
  `application` y `ui` vacías. Migración 0029 aplicada a `xula_dev` y
  `xula_test`. El odómetro inicial no se corrige después del alta (supuesto:
  es el punto de partida de cada viaje). La corrección de vehículos y choferes
  queda fuera de T2: alta, listado y baja. 29 unitarios y 12 de integración en
  verde; `pnpm check` limpio. RED observado en dominio, permiso y casos de uso.
- **L4** — T3: `crearBitacoraDeViajes` (salida y regreso con la fila del
  vehículo o del viaje bloqueada `FOR UPDATE`; hora `now()` de la base),
  `consultasDeViajes`, pantallas `/flotilla` (en camino), `/flotilla/salida` y
  `/flotilla/viajes/[id]/regreso`. El rechazo vuelve al formulario. Flotilla
  entra a la navegación en un grupo nuevo, «Operación», visible para todos
  los roles: el mostrador captura los viajes. Se agregaron los títulos de las
  siete pantallas (faltaban desde T2: `titulos.test.ts` no corre en
  `pnpm check`). `pnpm test` 4863 en verde con la base; `pnpm check` limpio.
- **L5** — T4: historial en `/flotilla` con filtros por GET (unidad, chofer,
  en camino o con regreso, rango de días de salida en Mérida), hasta 200
  viajes; ficha `/flotilla/vehiculos/[id]` con último km, km del mes y sus
  10 últimos viajes. Supuesto: un viaje cuenta en el mes en que salió.
  E2E `e2e/flotilla.spec.ts` 4/4 (uno sin JavaScript); `pnpm test` 4872 en
  verde; `pnpm check` limpio. Pendiente fuera de esta entrega: la
  corrección de vehículos y choferes de S3 y S4 (solo alta y baja).
