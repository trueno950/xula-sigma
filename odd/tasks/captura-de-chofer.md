# Captura de flotilla: fotos de evidencia y captura del chofer

Objetivo: que cada salida, regreso y carga pueda llevar foto del odómetro (y
del ticket en la carga), y que el chofer capture desde su celular con un QR de
la unidad y un PIN, sin cuenta. Rama `feat/captura-de-chofer`. Entrega: dos PR
(fotos; captura del chofer). Runner: Vitest (`unit` e `integration`) y
Playwright. Scope de commits: `operacion`.

## Specs

- **S1** — Origen: «para que un chofer registre, como seria mas facil?
  porque muchas veces son personas que no usan mucho la tecnologia». A los
  dos caminos propuestos (captura en el palacio y captura del chofer con QR y
  PIN): «podemos implementar las dos». A «¿la foto del odómetro es
  obligatoria?»: «Obligatoria (Recomendado)», que decía: «Sin foto del
  odómetro (y del ticket en una carga) no se guarda. Frena el km inventado;
  pide cámara y datos para subirla.»
- **S2** — Fotos en la captura del palacio (supuesto: opcionales, porque el
  operador captura lo que le dicen y la foto la trae el chofer si la trae):
  la salida y el regreso aceptan foto del odómetro; la carga, foto del
  odómetro y del ticket. JPEG o PNG, hasta 8 MB cada una.
- **S3** — Las fotos se guardan en el almacén de objetos (regla 10), no en el
  contenedor, y **no** son públicas: se ven solo con sesión del municipio, por
  una ruta del servidor que lee bajo RLS. La ficha de la unidad y el listado
  muestran que hay foto y la abren.
- **S4** — Acceso del chofer (supuestos): el administrador asigna a cada
  chofer un PIN de 4 dígitos (se guarda con hash, nunca en claro) y puede
  cambiarlo. Cada unidad tiene un QR imprimible desde su ficha que abre
  `/chofer/<unidad>`. La pantalla no pide cuenta: el chofer elige su nombre y
  escribe su PIN en cada captura. A «¿cómo dice el chofer quién es antes de
  poner su PIN?»: «Toca su nombre (Recomendado)», que decía: «Lista de
  choferes activos como «Jorge C.» (nombre e inicial), toca el suyo y pone
  su PIN.» Un PIN de dígitos iguales o en serie (1111, 1234) se rechaza
  (supuesto). Tras 5 PIN equivocados del mismo chofer en
  15 minutos se rechaza todo intento de ese chofer hasta que pase la ventana.
- **S5** — Captura del chofer: una sola pantalla con «Salgo» (motivo,
  destino, km y foto del odómetro), «Regresé» (km y foto del odómetro) y
  «Cargué gasolina» (litros, km, folio, foto del odómetro y del ticket). Las
  fotos son **obligatorias** (S1). Las mismas reglas de odómetro, viaje
  abierto, unidad o chofer de baja y folio que la captura del palacio. Lo
  capturado cuenta de inmediato y queda marcado «capturado por el chofer».
- **S6** — Tabla o columnas nuevas con `ayuntamiento_id`, RLS y su test de
  aislamiento; cada captura deja traza en `bitacora`; una unidad de otro
  municipio responde 404; la pantalla del chofer funciona sin JavaScript
  (con JavaScript reduce las fotos antes de enviarlas).

## Tasks

| ID | Specs | Ruta | Estado | Commit |
|---|---|---|---|---|
| T1 | S3 | inline | hecho | ver L3 |
| T2 | S2, S3, S6 | inline | hecho | ver L4 |
| T3 | S4, S6 | inline | hecho | ef45b7f |
| T4 | S5, S6 | inline | hecho | 2fed3c6, d9b5240 |

- T1: `shared/almacen` con la conexión a R2 que comparte el escudo y un
  almacén de archivos privados (guardar y leer por clave, con tipo de
  contenido). Risk: item 5 (variable de entorno nueva) y item 2 (frontera
  entre municipios dentro del bucket).
- T2: migración de fotos de flotilla, subida opcional en salida, regreso y
  carga del palacio, ruta que sirve la foto con sesión. Risk: item 2 (RLS) y
  item 1 (formato persistido nuevo).
- T3: PIN del chofer (migración, hash, ritmo por chofer) y QR de la unidad.
  Risk: item 2 (credencial nueva).
- T4: pantalla pública `/chofer/[vehiculoId]` y sus tres capturas. Risk:
  item 2 (superficie pública sin sesión) y item 1 (quién registró deja de ser
  siempre un usuario).

Ruta inline en las cuatro: cada una depende de la anterior. PR 1 = T1 y T2;
PR 2 = T3 y T4.

## Log

- **L1** (2026-12-02) — «para que un chofer registre, como seria mas facil?
  porque muchas veces son personas que no usan mucho la tecnologia»;
  «podemos implementar las dos»; foto: «Obligatoria (Recomendado)».
- **L2** — Mapa: el almacén R2 vive en `marca` (`application/puertos.ts`,
  `infrastructure/almacenR2.ts`, solo PNG, URL pública) y dependency-cruiser
  solo deja usar S3 desde ahí; el cuerpo de las Server Actions está limitado
  a 2 MB y el del proxy a 10 MB, así que las fotos entran por Route Handler;
  `intentos_acceso` limita ritmo con un CHECK cerrado de tipos; `bitacora`
  acepta `actor` nulo; `viajes` y `cargas_de_combustible` exigen
  `registrado_por_usuario_id`; `qrcode` ya es dependencia.
- **L3** — T1: el escudo no se movió (era más riesgo que valor): solo su
  conexión pasó a `shared/almacen/clienteR2.ts`. Nuevo `almacenR2Privado`
  (clave, no URL; lectura solo con el prefijo del municipio y sin `..`),
  `revisarFoto` (JPEG o PNG por firma, hasta 8 MB) y un almacén en memoria
  que el E2E y el desarrollo usan con `XULA_ALMACEN_EN_MEMORIA=1`. Mismo
  bucket que el escudo: el dominio público dejaría bajar una foto sabiendo su
  clave, que lleva un uuid aleatorio y nunca sale del servidor (riesgo
  aceptado, ver `almacenR2Privado.ts`). RED observado en los cinco archivos
  de test.
- **L4** — T2: migración `0032_fotos_de_flotilla` (tabla con FORCE RLS,
  `GRANT SELECT, INSERT`, una foto por momento, la clave obligada a la carpeta
  de flotilla del municipio, y la clave `(id, ayuntamiento_id)` que le faltaba
  a `cargas_de_combustible` para su FK). Las fotos se revisan antes de abrir
  la transacción y se suben adentro, después de las reglas del km: una
  captura rechazada no sube nada y un almacén caído la revierte entera.
  `/flotilla/fotos/[id]` entrega la foto con sesión y bajo RLS (404 si es de
  otro municipio). `CampoDeFoto` reduce la foto a 1600 px con JavaScript; el
  límite de cuerpo de las Server Actions sube de 2 a 10 MB, el mismo techo
  del proxy. RED observado en dominio de fotos, captura y acciones; la
  reducción (`medidaReducida`) se escribió con su test en el mismo paso, sin
  RED aparte. `pnpm test` 5015 en verde; `pnpm check` limpio; E2E de fotos,
  combustible y flotilla 8/8.
- **L5** (2026-12-02) — El usuario eligió «Toca su nombre (Recomendado)».
  T3 en `feat/acceso-de-chofer`: migración `0033_pin_de_chofer`
  (`choferes.pin_hash` con CHECK de prefijo argon2id, `pin_asignado_en`, y
  el tipo `chofer` en el CHECK de `intentos_acceso` con límite 5 por
  ventana), `hashDePin` en `shared/auth`, `validarPin` en el dominio,
  `asignarPin` solo para `ADMIN_MUNICIPAL` con traza `ASIGNACION_DE_PIN`,
  formulario en la corrección del chofer, «Con PIN»/«Sin PIN» en el
  listado, y la hoja imprimible `/flotilla/vehiculos/[id]/qr` (el layout
  del panel esconde la navegación al imprimir). RED observado en el
  dominio, el hash, la asignación contra Postgres y la acción; el trazo del
  QR y la hoja se escribieron con su test en el mismo paso. `pnpm test` 5046
  en verde, `pnpm check` limpio, E2E de PIN y flotilla 6/6.
- **L6** — T4: migración `0034_captura_de_chofer` (`viajes` y
  `cargas_de_combustible` admiten `registrado_por_chofer_id` con FK compuesta
  al chofer del municipio y CHECK `*_un_autor`: exactamente un autor; el
  usuario deja de ser obligatorio). `escribirComo` separa la autoría del
  permiso: el palacio firma con su usuario y el chofer sin actor, con
  acciones `*_POR_CHOFER`. `capturaDeChofer` exige fotos, después el PIN
  (`limitarFallos` cuenta solo los fallos; con `limitarRitmo` cada captura
  gastaba la ventana) y reutiliza `salidaComo`, `regresoComo` y
  `registrarComo`. Pantalla pública `/chofer/[vehiculoId]` sin sesión, con
  nombres cortos (`nombresCortos`) de los choferes con PIN; los listados
  marcan «Capturado por el chofer». RED observado en aislamiento,
  `limitarFallos`, dominio, caso de uso, acciones y pantalla.
- **L7** — Revisión de f39f11c (corrección): `limitarFallos` contaba, verificaba
  y anotaba en transacciones separadas y ocho envíos en paralelo verificaban
  ocho PIN; ahora todo va en una transacción con `pg_advisory_xact_lock` por
  clave (RED observado: 8 verificaciones contra 5). El regreso del chofer no
  guardaba quién lo capturó: migración `0035_regreso_por_chofer`
  (`viajes.regreso_por_chofer_id` con FK compuesta).
