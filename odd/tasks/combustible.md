# Control de combustible: cargas, rendimiento y alertas

Objetivo: registrar cada carga de combustible de una unidad con sus litros y
su km, calcular el rendimiento entre cargas y marcar las que se salen del
promedio. Rama `feat/combustible`. Entrega: `ask-on-risk`. Runner: Vitest
(`unit` e `integration`) y Playwright. Scope de commits: `operacion`.

## Specs

- **S1** — Origen: a «Lo siguiente es el control de combustible», «dale».
  A «¿Qué registra el ayuntamiento cada vez que se carga combustible a una
  unidad?»: «Litros + km (Recomendado)», que decía: «Unidad, litros
  cargados, km del odómetro y folio del vale o ticket. El sistema calcula el
  rendimiento (km por litro) entre cargas y marca las que se salen del
  promedio de esa unidad. Sin pesos: no es tesorería.» Se adelanta el módulo
  que `ROADMAP.md` dejaba al final de la Fase 5.
- **S2** — Carga (supuestos en los límites): unidad activa, litros entre 0.1
  y 500 con hasta dos decimales, km del odómetro y folio obligatorio de 1 a
  30 caracteres. La hora la pone el servidor. Captura quien puede escribir
  (`OPERADOR` y `ADMIN_MUNICIPAL`). Una unidad de baja no carga. Sin
  montos en pesos.
- **S3** — Odómetro: el km de una carga no puede ser menor que el último km
  conocido de la unidad, y una carga también lo mueve (supuesto: el odómetro
  solo avanza, venga de un viaje o de una carga). Una carga no se corrige: el
  administrador la anula y se captura otra; la anulada deja de contar para
  el último km y el rendimiento. El folio no se repite entre las cargas
  vigentes de una misma unidad (supuestos, ver L3).
- **S4** — Rendimiento (supuestos en el método y el umbral): tanque lleno,
  así que el rendimiento de una carga es `(km de esta carga - km de la carga
  anterior) / litros de esta carga`. La primera carga de una unidad no tiene
  rendimiento. Una carga está **bajo el promedio** cuando su rendimiento es
  menor al 75% del promedio de las cargas anteriores de la unidad, y solo
  cuando hay al menos tres anteriores con rendimiento.
- **S5** — Pantallas: listado de cargas con filtros por unidad y rango de
  días, con su rendimiento y la marca de bajo promedio; formulario de carga;
  la ficha del vehículo muestra su rendimiento promedio y sus últimas cargas.
- **S6** — Tabla nueva con `ayuntamiento_id`, RLS y su test de aislamiento;
  cada carga deja traza en `bitacora`; un id de otro municipio responde 404;
  el formulario funciona sin JavaScript.

## Tasks

| ID | Specs | Ruta | Estado | Commit |
|---|---|---|---|---|
| T1 | S2-S4, S6 | inline | hecho | ver L2 |
| T2 | S5, S6 | inline | hecho | ver L4 |

- T1: dominio (rendimiento y bajo promedio), migración 0030, esquema, test de
  aislamiento, caso de uso de la carga y su repositorio. Risk: item 2
  (política RLS nueva).
- T2: formulario, acción, listado con filtros, pestaña, ficha, fila en
  `AGENTS.md` y E2E.

Ruta inline en las dos: T2 depende de T1, no hay unidades paralelas.

## Log

- **L1** (2026-12-02) — «dale» a seguir con el control de combustible; a la
  pregunta de qué se registra en cada carga: «Litros + km (Recomendado)».
- **L2** — T1: dominio `combustible.ts` (`validarCarga`,
  `rendimientoDeCargas`), migración `0030_combustible` (tabla
  `cargas_de_combustible` con FORCE RLS, política de tenant y `GRANT SELECT,
  INSERT`: una carga no se corrige ni se borra), aplicada a `xula_dev` y
  `xula_test`. `controlDeCombustible` registra con la fila del vehículo
  bloqueada y calcula el rendimiento por unidad sobre la serie completa,
  antes de aplicar el rango de días (RED observado: filtrar primero dejaba
  sin rendimiento a la primera carga del rango). `ultimoKm` ahora cuenta
  también las cargas. Vive dentro del módulo `flotilla`, sin módulo nuevo.
  Riesgo aceptado: un regreso y una carga simultáneos no se ordenan (el
  regreso bloquea el viaje, no el vehículo), así que una carga podría
  guardar menos km que esa llegada.
- **L3** — Revisión de `1cd0f74` aprobada, con hallazgos consultivos.
  Corregidos: (a) una carga inmutable con un km capturado de más bloqueaba
  para siempre los viajes y cargas de la unidad, y un doble envío guardaba
  la misma carga dos veces: migración `0031_anular_cargas` con anulación
  lógica (`anulada_en`, `anulada_por_usuario_id`, `GRANT UPDATE` solo sobre
  esas dos columnas), anula solo `ADMIN_MUNICIPAL` con traza
  `ANULACION_DE_CARGA`, y folio único entre las vigentes de la unidad
  (`FolioDeCargaDuplicadoError`); (b) la serie se ordena por km y no por
  `cargada_en`, que es el inicio de la transacción; (c) tests nuevos: dos
  cargas a la vez (RED sin el lock), día de Mérida contra UTC, filtro por
  unidad con dos unidades, anulación y folio. El esquema se partió en
  `esquemaDeVehiculos.ts` y `esquemaDeCombustible.ts` (Drizzle: «No schema
  changes»). Sin cambio, a propósito: el listado lee la historia entera del
  municipio para calcular el rendimiento; una flotilla municipal son decenas
  de unidades y pocos miles de cargas al año. Los rangos de litros y folio
  los valida el borde con Zod en T2; la base los respalda con CHECK.
- **L4** — T2: pestaña «Combustible» en `/flotilla/combustible` (listado
  con filtros por unidad y días, rendimiento por carga e insignia «Bajo el
  promedio»), formulario `/flotilla/combustible/carga` (litros con coma o
  punto, hasta dos decimales) y sección de combustible en la ficha con el
  promedio, las últimas 10 cargas y la anulación con casilla (solo
  `ADMIN_MUNICIPAL`). `BajaDeRegistro` acepta texto de casilla, botón y
  campos ocultos. Dos filas en la tabla de formularios nativos de
  `AGENTS.md`. `pnpm test` 4960 en verde; `pnpm check` limpio; E2E
  `combustible.spec.ts` y `flotilla.spec.ts` 7/7. El `pnpm build` local
  tardó ~6 min y rebasó los 180 s del `webServer`: el E2E corrió contra el
  mismo build arrancado aparte.
