# Mapa operativo: zoom, calles con varios hechos y agrupación por cercanía

Objetivo: que `/mapa-operativo` sirva al alcalde y al administrador para ver el estado de obras y reportes sin perder la vista, sin pines encimados y sin estados escondidos. Rama `feat/mapa-zoom-y-agrupacion`, entrega `ask-on-risk`, runner Vitest (`pnpm test:unit`) y Playwright (`e2e/mapa-operativo.spec.ts`).

## Specs

- **S1** — Un refresco en vivo con datos distintos (un reporte nuevo, un cambio de estado) redibuja los pines y **conserva el zoom y el centro** que dejó la persona. Solo un cambio de territorio (otra caja) vuelve a encuadrar.
- **S2** — Elegir una calle en el panel acerca el mapa a su pin —al zoom de calle, o al actual si ya está más cerca— y abre su ventana. Elegir el pin en el mapa solo abre su ventana: no mueve la vista.
- **S3** — Un botón «Ver todo el territorio» devuelve la vista a la caja del territorio elegido.
- **S4** — La rueda del ratón no hace zoom mientras la persona se desplaza por la página; se activa al hacer clic en el mapa y se apaga al salir de él. Los botones de zoom y el teclado siguen funcionando siempre.
- **S5** — El pin de una calle con hechos en más de un estado lleva un aro dividido por color de estado, con una porción proporcional a cuántos hechos hay en cada uno. Con un solo estado, el pin se ve como hoy.
- **S6** — El pin de una calle con más de un hecho lleva un contador con el total de hechos, aparte de la insignia de orden (L3), que se queda.
- **S7** — Si los hechos de la calle son de más de un tipo, el icono del pin es «varios tipos», no el tipo que más se repite.
- **S8** — Si en la calle hay reportes y obras a la vez, el pin lo marca y la ventana dice cuántos de cada uno («2 reportes · 1 obra»).
- **S9** — Por debajo del zoom de calle, los pines a menos de 44 px en pantalla se juntan en una burbuja con el total de hechos, el aro de estados de S5 y el aro de atraso si alguno está atrasado. Hacer clic en la burbuja acerca hasta sus calles. A partir del zoom de calle no se agrupa nada.
- **S10** — Elegir en el panel una calle que está dentro de una burbuja acerca hasta que su pin queda solo y abre su ventana (consecuencia de S2 + S9).
- **S11** — Capas: el formulario de filtros suma «Mostrar» (Todo / Solo reportes / Solo obras) y la casilla «Solo atrasados». Son filtros de la URL (`?recurso=`, `?atrasados=1`), con chip removible, y funcionan sin JavaScript; los conteos, la leyenda y el panel los respetan.

Supuesto: S11 como filtro de servidor y no como interruptor solo de cliente, para que conteos, leyenda y panel digan lo mismo que el mapa y funcione sin JavaScript (decisión del agente, registrada en L3).

## Tasks

- [x] **T1** (S1-S4) zoom y vista — inline — commit: `33a8867`
- [x] **T2** (S5-S8) pin de varios hechos — inline — commit: `bf2cfd3`
- [x] **T3** (S9-S10) agrupación por cercanía, código propio — inline — commit: `fad8079`
- [x] **T4** (S11) capas por URL — inline — commit: `91a0e93`
- [x] **T5** E2E del mapa y suite completa — inline — commit: `ba35809`

## Log

- **L1** (2026-11-28) — «quiero que nos enfoquemos en mejorar mas la parte del mapa, quiero que mejores el comportamiento del zoom, agregar casos de uso en caso de que se den dos repores en la misma calle o mas como se pintan los iconos, otros ejemplos que consideres para el mapa, ya que es una herramienta que va servir para que el alcalde o admin vea el estatus de las obras, reportrs etc»
- **L2** (2026-11-28) — Agrupación de pines cercanos: «Código propio (Recommended)» — sin dependencia nueva.
- **L3** (2026-11-28) — Diagnóstico: un cambio real de datos desmonta el mapa (`firmaDeVista` incluye marcadores) y pierde zoom; el pin usa icono y color predominantes y esconde los otros estados; la insignia es el orden, no el conteo; elegir fila no acerca. Capas como filtro de URL por consistencia con conteos y sin-JS.
- **L4** (2026-11-28) — RED/GREEN por tarea con Vitest. El E2E encontró dos defectos propios: «Cómo leer un pin» abierto agrandaba la leyenda y tapaba el pin (ahora va plegado), y redibujar en cada `zoomend` dejaba dos ventanas por la animación de 200 ms de Leaflet (ahora solo redibuja si cambian las burbujas). S9-S10 se prueban con el doble de Leaflet: el escenario E2E dibuja una sola calle.
- **L5** (2026-11-28) — Evidencia: `pnpm test` 812 archivos / 4559 tests en verde con Postgres local; `pnpm check` en verde; `e2e/mapa-zoom.spec.ts` + `e2e/mapa-operativo.spec.ts` 16/16. Pendiente: push y PR, decisión del usuario.
