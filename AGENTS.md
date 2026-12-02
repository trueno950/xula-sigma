# Reglas de revisión — XULA SIGMA

Archivo de reglas para revisión automatizada de código. Condensado a
propósito. La versión completa vive en `docs/`.

**Contexto:** SaaS multi-tenant para ayuntamientos de Yucatán. Varios
municipios en una sola base de datos, aislados por `ayuntamiento_id` y RLS.
El código lo escribe una IA. Esta revisión es el control que reemplaza a la
lectura humana del diff.

**El modo de falla grave no es un bug visible: es que los datos de un
municipio se vean desde otro y nadie se entere.** Ante la duda en algo que
toca datos, marcá el hallazgo.

---

## Las 12 reglas que nadie rompe

1. `any` está prohibido. Se usa `unknown` + type guard.
2. **En `src/`**, todo acceso a base de datos pasa por `withTenant`. Hay
   **cuatro** excepciones sancionadas, las cuatro en `shared/tenancy`, y
   ninguna más:

   - `resolverAyuntamientoPorSubdominio`: resuelve el tenant antes de que
     exista uno, lee solo el directorio público de `ayuntamientos` y su
     garantía la da RLS, no la función.
   - `withAltaDeAyuntamiento` (`provision.ts`): da de alta un municipio,
     cuando el tenant todavía no existe porque se está creando. Corre bajo
     un **tercer rol de Postgres**, `xula_super_admin`, con su propio
     conjunto de políticas: no puede crear a nadie que no sea
     `ADMIN_MUNICIPAL`, no puede crear una segunda fila de plataforma, y de
     `usuarios` solo lee cuatro columnas del `ADMIN_MUNICIPAL` de su tenant.
     Ver ADR 0001 §2 y diseño D7.

   - `exigirRolSinPrivilegios` (`withTenant.ts`): pregunta con qué rol
     está conectada la aplicación. **Entró el 2026-08-21 por este mismo
     mecanismo**, que es el que la regla exige antes de abrir una salida
     nueva.

     Se nombra aparte porque no es de la misma clase que las otras dos: no
     lee una tabla del esquema sino `pg_roles`, el catálogo del sistema, y
     no devuelve datos sino un veredicto. No tiene tenant que poner porque
     corre antes de que exista uno —es, justamente, la afirmación de que
     va a haber filtrado— y ponerle uno sería circular. Su única salida es
     negarse: con `SUPERUSER` o `BYPASSRLS`, el proceso no sirve un
     request. Ver `rolDeAplicacion.ts` y ADR 0001 §2.

   - `suscribirActualizaciones` (`notificacionesDeTenant.ts`): mantiene el
     LISTEN compartido de actualizaciones en vivo. **Entró el 2026-09-24 por
     este mismo mecanismo**, que es el que la regla exige antes de abrir una
     salida nueva.

     No tiene tenant que fijar porque LISTEN no lee filas ni ejecuta una
     consulta de negocio: recibe un canal que la ruta ya derivó del contexto
     autenticado del servidor. Su única salida entrega el payload de ese
     canal a sus consumidores; la conexión es privada del módulo, perezosa y
     de máximo una. Postgres y `canalDeTenant`, no la petición, ponen el
     límite entre municipios. Ver `notificacionesDeTenant.ts` y diseño D4.

   **Ningún comentario de `src/shared/tenancy` cuenta ni enumera estas
   salidas.** Cada función explica la suya en su archivo; la lista es esta y
   solo esta. La regla existe porque esa lista llegó a estar copiada en seis
   comentarios del módulo y las seis quedaron viejas: cada vez que entró una
   salida nueva, ninguna copia falló, porque un comentario no tiene CI. Un
   comentario de ese módulo que diga "la única", "la segunda" o "y la
   última" es hallazgo **aunque el número esté bien hoy** — lo que no se
   escribe es el número, no el número equivocado.

   Las cuatro comparten forma: conexión privada del módulo, una sola salida, y
   el límite lo pone Postgres y no la función. Cualquier otro acceso sin
   tenant desde `src/` es hallazgo, incluido uno nuevo que invoque este
   precedente —que ya se usó cuatro veces y no se usa una quinta sin
   actualizar esta regla.

   **`scripts/*.sql` es otra categoría y siempre lo fue.** Son actos de
   operación: los corre una persona con `psql` y credenciales del entorno,
   no hay proceso que los invoque y no son superficie alcanzable desde la
   aplicación. La regla de las dos puertas no los gobierna porque no son
   una puerta: nadie los cruza sin acceso a la base, y quien ya tiene ese
   acceso no necesita el script.

   Lo que sí los gobierna, y es hallazgo si falta:

   - Corren con el rol de **menor** privilegio que alcance, nunca con el
     superusuario ni con el owner salvo que la tarea lo exija.
   - El límite lo siguen poniendo las políticas, no el script: si RLS lo
     dejara hacer de más, el script está mal aunque hoy no lo haga.
   - Un `UPDATE` o `DELETE` frenado por RLS devuelve **cero filas sin
     error**. Todo script que escriba cuenta las filas afectadas y falla si
     no son las esperadas.
   - Ningún secreto adentro: contraseñas y hashes entran por `-v`.

   Los diez que existen hoy, con lo que hace cada uno —el contador va con
   la lista y no aparte, porque un número suelto es el que se queda viejo:

   - `bootstrap.sql`: roles, con el superusuario del proveedor.
   - `plataforma.sql` y `plataforma-admin.sql`: siembra del ayuntamiento
     reservado.
   - `restablecer-admin.sql`: destraba a un `ADMIN_MUNICIPAL` (decisión de la
     tarea 4.16 de `auth-rbac`). Deja una temporal nueva —24 h y cambio
     obligatorio, marcada en la misma sentencia que el hash—: una clave que
     dicta una operadora no es la clave de la persona, y sin la marca el
     destrabe no destraba a quien traía la marca vencida.
   - `auditar-raices.sql`: lista los lugares que violan el MUST de raíz de
     `jerarquia-territorial`.
   - `reparar-raices-huerfanas.sql`: les da padre a los lugares de baja que
     quedaron colgados; corre después del anterior, que es el que los halla.
   - `baja-calles-fuera-de-asentamiento.sql`: da de baja las calles activas
     que cuelgan de un lugar que no es asentamiento.
   - `migrar-sectores-a-zonas.sql`: mueve los domicilios de sector o manzana
     a su asentamiento, crea una zona por sector y borra físicamente esas
     filas. Es el que motivó el `GRANT DELETE` de la excepción de abajo.
   - `spike-busqueda-personas.sql`: el banco que sostiene los números del
     ADR 0002, contra un Postgres desechable.
   - `deshacer-fusion.sql`: devuelve a una persona del padrón a existir por
     separado y recolapsa su subárbol de fusiones directas. Es la vía de
     operación que reemplaza a `revertirFusion`, retirada del código.

   `pnpm reglas` sí los mira, pero no con las dos puertas: sobre
   `scripts/*.sql` corren las reglas que no dependen de `src/` —RLS de tabla
   nueva, folio por secuencia y `SET LOCAL`—, y no corre el conteo de
   métricas, que se limita a `src/**`.

   **El andamiaje de los tests de aislamiento es una tercera categoría.**
   `*DePrueba.ts` y `*.isolation.test.ts` viven dentro de `src/` y abren
   conexión propia. No sirven ningún request, y la conexión cruda es
   justamente lo que prueban: `municipiosDePrueba.ts` expone `owner` —un rol
   que `xula_app` no tiene— y `appSinTenant`, cuyo único propósito es
   comprobar que una consulta sin tenant fijado no ve nada. Pedirle que pase
   por `withTenant` sería pedirle que pruebe RLS a través de lo que está
   probando. `esquema.isolation.test.ts` le pregunta a Postgres por el
   esquema real por la misma razón.

   Los que hoy abren conexión son `municipiosDePrueba.ts`,
   `superAdminDePrueba.ts`, `esquema.isolation.test.ts` y
   `escuchaDePrueba.ts` —este último abre la suya para un `LISTEN` real, de
   máximo una; `carrerasDeCalleDePrueba.ts` solo importa un tipo—, pero
   `pnpm reglas` reconoce la categoría por el nombre y no por una lista: un ayudante nuevo
   no debe obligar a editar el verificador. Es la diferencia con las salidas de producción, que sí se
   enumeran, y el motivo es el que separa a las dos categorías: una salida de
   producción es superficie alcanzable desde la aplicación y el andamiaje de
   tests no existe fuera de `pnpm test`.
3. `SET LOCAL` dentro de transacción. Nunca `SET` suelto.
4. `ayuntamiento_id` sale del contexto del servidor, nunca del cliente.
5. Tabla nueva = RLS + test de aislamiento, en el mismo commit.
6. `domain` no importa nada. Ni Drizzle, ni Next, ni React.
7. Folio consecutivo por ayuntamiento, con lock en transacción.
8. Recurso de otro tenant devuelve 404, nunca 403.
9. Dato sensible = categoría cerrada. Jamás texto libre.
10. Assets a object storage. El filesystem del contenedor es efímero.
11. El test se escribe antes que el código.
12. El diff se lee completo antes de aceptar.

---

## Antipatrones que bloquean

| # | Antipatrón | Alternativa |
|---|---|---|
| 1 | `any` | `unknown` + type guard |
| 2 | Conexión a base de datos sin `withTenant` | Siempre por `shared/tenancy` |
| 3 | `SET` en vez de `SET LOCAL` | `SET LOCAL` dentro de transacción |
| 4 | `ayuntamiento_id` recibido del cliente | Del contexto de sesión del servidor |
| 5 | Tabla nueva sin RLS | Política RLS + test de aislamiento |
| 6 | `domain/` importando Drizzle, Next o React | Puertos e inversión de dependencias |
| 7 | SQL en el caso de uso | Repositorio |
| 8 | Importar `modules/x/domain` desde otro módulo | Puerto propio + adaptador |
| 9 | Secuencia de base de datos para folios | Contador por tenant con lock |
| 10 | 403 al pedir recurso de otro tenant | 404 |
| 11 | Texto libre donde puede ir dato sensible | Categoría cerrada tipada |
| 12 | Asset subido al filesystem del contenedor | Object storage |
| 13 | Colores de marca aplicados en cliente | Inyección en servidor |
| 14 | `try/catch` que traga el error | Manejo específico o re-throw |
| 15 | Más de 3 niveles de anidación | Early returns |
| 16 | Nombres vagos: `data`, `temp`, `info` | Nombre del concepto |
| 17 | Comentario que reformula el código | Borrarlo |
| 18 | `"use client"` por defecto | Server Component salvo justificación |
| 19 | Entrada sin validar con Zod | Esquema Zod en el borde |
| 20 | Acentos o eñes en identificadores | Sin diacríticos |
| 21 | Módulo creado con capas incompletas | Las cuatro capas desde el inicio |
| 22 | Dependencia nueva sin justificar | Justificar en el PR |
| 23 | La misma explicación en dos archivos | Dejarla en uno, el resto apunta |
| 24 | Comentario que afirma comportamiento sin test | Escribir el test |
| 25 | Cita a línea de un paquete sin la versión | `archivo:línea` + versión |
| 26 | `PaginaDePanel` anidado sin `migaja` | Prop `migaja` con la ruta hasta ahí |

---

## Revisión de migraciones SQL

Toda migración que crea una tabla hace **cuatro** cosas. Falta una, es
hallazgo:

1. Columna `ayuntamiento_id`
2. `ENABLE` + `FORCE ROW LEVEL SECURITY`
3. Política de tenant
4. `GRANT` al rol de aplicación

Falta el `GRANT` y falla ruidosamente en el primer request. **Falta el RLS
y no falla nunca** — hasta que hay un segundo municipio en producción.

Marcá también: `BYPASSRLS` en cualquier rol, y el rol de aplicación como
owner de una tabla.

### La única excepción: catálogos de plataforma

Una tabla puede entrar sin `ayuntamiento_id`, sin RLS y sin política
**solo** si no guarda ningún dato de un municipio. Hoy hay una:

- `abreviaturas` (`padron`): el diccionario `ma` → `maria` que expande
  nombres antes de normalizarlos. No cambia entre Motul y Ticul, así que no
  hay dato municipal que pueda fugarse. **Entró el 2026-08-22 por este
  mismo mecanismo.**

  Lo que la protege no es una política sino el `GRANT`: `SELECT` para el
  rol de aplicación y **nunca** `INSERT` ni `UPDATE`. El catálogo se cura a
  mano. Una tabla de esta clase con permiso de escritura para `xula_app` es
  hallazgo aunque no tenga dato de municipio.

`ayuntamientos` también entra sin `ayuntamiento_id`, y no por esta
excepción: no es un catálogo sino la raíz del tenant —su propio `id` ES el
municipio— y su política filtra por esa columna. Se nombra acá porque
`pnpm reglas` la lleva en la misma lista, y una excepción que no está
escrita se lee como un olvido.

**Una segunda no entra sin agregarse a esta lista**, igual que las salidas
a la base de la regla 2 y por la misma razón: la excepción anterior se
escribió en `docs/architecture/invariantes-criticos.md`, que no es un
archivo de reglas, y esta revisión no la vio. Una excepción que vive fuera
de las reglas es indistinguible de un olvido, que es exactamente el modo de
falla que este documento existe para evitar.

### La única excepción: ampliación de privilegio para un script operativo

Una migración puede ampliarle al rol de aplicación un verbo que otra
migración le había negado a propósito **solo** si esa ampliación es la
condición necesaria para un script de `scripts/*.sql` que ya cumple su
propia gobernanza (rol de menor privilegio, las políticas como único
límite, conteo de filas afectadas). Hoy hay una:

- `drizzle/0018_grant_baja_fisica_lugares.sql`: `GRANT DELETE` sobre
  `lugares` a `xula_app`, que `drizzle/0007_territorio.sql` le había
  negado a propósito ("ninguna con DELETE: la baja de lugares es
  lógica"). El `DELETE` físico lo necesita
  `scripts/migrar-sectores-a-zonas.sql`, y ese script corre como
  `xula_app` porque `politicaTenant()` (`shared/tenancy/esquema.ts`)
  escribe cada política `to: "xula_app"` exclusivamente: ni siquiera
  `xula_migrator`, dueño del esquema, ve una fila bajo `FORCE ROW LEVEL
  SECURITY` sin esa política. **Entró el 2026-09-21 por este mismo
  mecanismo.**

  Lo que sigue acotando el verbo es la política de tenant,
  `lugares_tenant` (`FOR ALL`): `xula_app` puede borrar físicamente un
  `lugares` de su propio municipio, nunca de otro. La baja lógica sigue
  siendo la única vía que usa hoy la aplicación —ningún caso de uso
  invoca un `DELETE`—, pero esa garantía ya no vive en el privilegio:
  vive en que el código no lo use. Es riesgo residual aceptado, no
  ausente, y el `GRANT` es permanente: no se revierte al terminar la
  operación puntual que lo motivó. Lo que esta excepción gobierna es la
  **ampliación de un verbo negado a propósito**, no el universo de `DELETE`:
  `xula_app` ya lo tiene sobre `sesiones`, `verificaciones` e
  `intentos_acceso` (`drizzle/0001_auth.sql`) y sobre `calles_de_zonas`
  (`drizzle/0017`), y ninguna de esas apariciones pasó por aquí.

**Una segunda no entra sin agregarse a esta lista**, misma razón que la
excepción anterior.

---

## Revisión de tests

Los tests entran a la revisión a propósito.

- ¿El test **falla** si se rompe la implementación? Un test que pasa
  siempre no es un test. Es el modo de falla número uno del código
  generado por IA.
- ¿Testea comportamiento o implementación? Un spy sobre `padStart` no
  aporta nada y se rompe al refactorizar.
- ¿Mockea el puerto, o mockea el sujeto del test?
- Tabla con `ayuntamiento_id` sin su `*.isolation.test.ts` = hallazgo.
- Nombres que describen la regla, no `it("funciona")`.

---

## Capas

```
ui ──► application ──► domain ◄── infrastructure
```

| Capa | Importa de | Nunca importa de |
|---|---|---|
| `domain` | nada | application, infrastructure, ui, shared |
| `application` | domain, shared | infrastructure, ui |
| `infrastructure` | domain, application, shared | ui |
| `ui` | application, domain, shared | infrastructure |

Un módulo no importa de otro módulo: va por un puerto de su propio dominio.

---

## Server Actions

- Nunca reciben `ayuntamientoId` por parámetro. Sale de
  `getTenantContext()`. Es una superficie pública: recibe lo que el cliente
  quiera mandarle.
- Validan con Zod `safeParse` en la primera línea.
- No propagan excepciones al cliente. Devuelven `ActionResult<T>`.
- El mensaje de error está redactado para un operador municipal, en
  español. Nunca el texto de la excepción.

### La única excepción: formulario nativo sin `use client`

Una Server Action puede transportar el error por `redirect` +
`searchParams` en vez de devolver `ActionResult<T>` **solo** si es el
`action` de un `<form>` nativo y ningún componente cliente media *esa*
Server Action -nadie la envuelve con `useActionState` para leer su
retorno-. La condición es sobre la acción, no sobre el árbol entero del
formulario: una hoja `"use client"` puede convivir adentro del mismo
`<form>` para otra cosa, mientras el envío siga siendo el POST nativo del
navegador y nada intercepte esa acción en particular.

Lo que protege a todas las filas de esta tabla es lo mismo: el `redirect`
sigue redactando el mensaje para la operadora con la misma lista blanca de
tipos de error que usaría `ActionResult<T>` — la regla de arriba no se
relaja, solo cambia el transporte. `ActionResult<T>` solo lo puede leer
`useActionState`, y esa API exige `"use client"` alrededor de la propia
acción; una acción sin ese límite de cliente no tiene quién lea el valor
que devuelva, y devolverlo sería código muerto.

| Acción | Módulo | Forma del formulario |
|---|---|---|
| `altaDePersonaAction` | `padron` | Server Component, `<form action={...}>` |
| `fusionarPersonasAction` | `padron` | Server Component, `<form action={...}>` |
| `editarPersonaAction` | `padron` | Server Component, `<form action={...}>` |
| `darDeBajaPersonaAction` | `territorio` | Server Component, `<form action={...}>` |
| `cambiarColoresAction` | `marca` | Server Component, `<form action={...}>` |
| `restablecerColoresAction` | `marca` | Server Component, `<form action={...}>` |
| `cambiarEscudoAction` | `marca` | Server Component, `<form action={...}>` con archivo |
| `quitarEscudoAction` | `marca` | Server Component, `<form action={...}>` |
| `altaDeLugarAction` | `territorio` | Server Component, `<form action={...}>` |
| `editarLugarAction` | `territorio` | Server Component, `<form action={...}>` |
| `darDeBajaLugarAction` | `territorio` | Server Component, `<form action={...}>` |
| `reparentearLugarAction` | `territorio` | Server Component, `<form action={...}>` |
| `altaDeCalleAction` | `territorio` | Server Component, `<form action={...}>` |
| `renombrarCalleAction` | `territorio` | Server Component, `<form action={...}>` |
| `ubicarCalleAction` | `territorio` | Server Component, `<form action={...}>` |
| `reparentearCalleAction` | `territorio` | Server Component, `<form action={...}>` |
| `darDeBajaCalleAction` | `territorio` | Server Component, `<form action={...}>` |
| `altaDeDomicilioAction` | `territorio` | Server Component, `<form action={...}>` |
| `corregirDomicilioAction` | `territorio` | Server Component, `<form action={...}>` |
| `darDeBajaDomicilioAction` | `territorio` | Server Component, `<form action={...}>` |
| `registrarMudanzaAction` | `territorio` | Server Component, `<form action={...}>` |
| `altaDeZonaAction` | `territorio` | Server Component, `<form action={...}>` |
| `renombrarZonaAction` | `territorio` | Server Component, `<form action={...}>` |
| `darDeBajaZonaAction` | `territorio` | Server Component, `<form action={...}>` |
| `agregarCalleAZonaAction` | `territorio` | Server Component, `<form action={...}>` |
| `quitarCalleDeZonaAction` | `territorio` | Server Component, `<form action={...}>` |
| `configurarDocumentosAction` | `constancias` | Server Component, `<form action={...}>` |
| `emitirConstanciaAction` | `constancias` | Server Component, `<form action={...}>` |
| `reimprimirConstanciaAction` | `constancias` | Server Component, `<form action={...}>` |
| `cancelarConstanciaAction` | `constancias` | Server Component, `<form action={...}>` |
| `altaDeReporteAction` | `reportes` | Server Component, `<form action={...}>` |
| `cambiarEstadoAction` | `reportes` | Server Component, `<form action={...}>` |
| `cambiarEstadoAction` | `intervenciones` | Server Component, `<form action={...}>` |
| `corregirIntervencionAction` | `intervenciones` | Server Component, `<form action={...}>` |
| `altaDeIntervencionAction` | `intervenciones` | Server Component, `<form action={...}>` |
| `programarObraAction` | `intervenciones` | Server Component, `<form action={...}>` |
| `asignarAreaAction` | `reportes` | Server Component, `<form action={...}>` |
| `cambiarUmbralDeAtrasoAction` | `reportes` | Server Component, `<form action={...}>` |
| `altaDeUsuarioAction` | `usuarios` | Server Component, `<form action={...}>` |
| `restablecerContraseniaAction` | `usuarios` | Server Component, `<form action={...}>` |
| `darDeBajaUsuarioAction` | `usuarios` | Server Component, `<form action={...}>` |
| `reactivarUsuarioAction` | `usuarios` | Server Component, `<form action={...}>` |
| `descartarClaveMostradaAction` | `usuarios` | Server Component, `<form action={...}>` |
| `cambiarContraseniaPropiaAction` | `usuarios` | Server Component, `<form action={...}>` |
| `altaDeVehiculoAction` | `flotilla` | Server Component, `<form action={...}>` |
| `darDeBajaVehiculoAction` | `flotilla` | Server Component, `<form action={...}>` |
| `altaDeChoferAction` | `flotilla` | Server Component, `<form action={...}>` |
| `darDeBajaChoferAction` | `flotilla` | Server Component, `<form action={...}>` |
| `corregirVehiculoAction` | `flotilla` | Server Component, `<form action={...}>` |
| `corregirChoferAction` | `flotilla` | Server Component, `<form action={...}>` |
| `registrarSalidaAction` | `flotilla` | Server Component, `<form action={...}>` |
| `registrarRegresoAction` | `flotilla` | Server Component, `<form action={...}>` |
| `registrarCargaAction` | `flotilla` | Server Component, `<form action={...}>` |
| `anularCargaAction` | `flotilla` | Server Component, `<form action={...}>` |
| `asignarPinAction` | `flotilla` | Server Component, `<form action={...}>` |
| `salidaDelChoferAction` | `flotilla` | Server Component, `<form action={...}>` |
| `regresoDelChoferAction` | `flotilla` | Server Component, `<form action={...}>` |
| `cargaDelChoferAction` | `flotilla` | Server Component, `<form action={...}>` |

Notas que no caben en la tabla, una por fila que las necesita:

- `altaDePersonaAction`: desde la rebanada 4, `FormularioDeAltaDePersona`
  también renderiza `<SugerenciaDeDuplicados />` (`"use client"`), pero esa
  hoja llama a `sugerirDuplicadosAction` -la otra excepción, abajo-, no a
  `altaDePersonaAction`: el envío del formulario sigue sin JavaScript de
  por medio para *esta* acción, funciona igual en la red móvil rural que
  describe `PRODUCT.md`.
- `fusionarPersonasAction` (rebanada 4): `FusionarPersonas.tsx` es un
  `<form action={...}>` sin `"use client"` en ningún componente de por
  medio, y `redirect(\`/padron/[id]?pestana=administrar&error=...\`)`
  redacta con la misma lista blanca (`NoAutorizadoError`,
  `NoEncontradoError`, `PersonaDadaDeBajaError` -una de las dos esta de baja-
  y `CurpsDistintasError` -las dos tienen CURP y no coinciden-, S4 y S5 de
  `persona-de-baja-coherente`). Desde T4 de `padron-ux` (S12) el error y el éxito
  vuelven a la ficha de la ganadora, que es la que se conserva, y no al
  listado: `/padron` no lee `?error=` y descartaba el mensaje.
- `editarPersonaAction`/`darDeBajaPersonaAction` (`padron-ux`, S9): mismo
  motivo exacto que `altaDePersonaAction`; los dos formularios viven
  plegados en el acordeón de «Administrar» de la ficha. La corrección
  redacta `NoAutorizadoError`, `NoEncontradoError`, `PersonaInvalidaError`
  y `CurpInvalidaError` y vuelve a la ficha con `?pestana=administrar`; la
  baja redacta `NoAutorizadoError`, `NoEncontradoError` y
  `PersonaDadaDeBajaError` -una segunda baja, que no reescribe la fecha-,
  vuelve a la ficha si el rechazo es de negocio y al listado cuando termina.
  Desde S1 de `persona-de-baja-coherente` la baja vive en `territorio`
  (`darDeBajaPersonaDelPadron`): cierra la residencia abierta en la misma
  transaccion, y `padron` no escribe `residencias`; la ficha recibe el
  formulario armado. Sin un id
  reconocible no hay ficha a la cual volver y las dos caen a `/padron`,
  mismo criterio que `registrarMudanzaAction`. Ninguna de las dos lee
  `ayuntamientoId` del formulario: sale del contexto del servidor.
- `altaDeLugarAction`/`editarLugarAction`/`darDeBajaLugarAction`
  (`capa-territorial`, rebanada 3): mismo motivo exacto que
  `altaDePersonaAction`, sin una segunda hoja cliente que complique el
  árbol. Redactan con `NoAutorizadoError`/`NoEncontradoError`; la de alta
  también `JerarquiaInvalidaError` -el rechazo de dominio cuando
  `puedeContener` da falso- y `CabeceraDuplicadaError` -una segunda
  cabecera activa en el municipio, `lugares_una_cabecera`-, y la de baja,
  `LugarConDependientesError` y sus subclases `LugarConCallesError` y
  `LugarConZonasError` -el asentamiento todavía tiene calles o zonas
  activas-, cada una con su propio mensaje.
- `reparentearLugarAction` (`capa-territorial`, rebanada 3): mismo motivo,
  y también redacta `JerarquiaInvalidaError`, `RaizInvalidaError` y
  `LugarConDomiciliosError` -mover a otro asentamiento un lugar con
  domicilios activos en su subárbol-.
- `altaDeCalleAction`/`renombrarCalleAction` (`capa-territorial`, rebanada
  4): mismo motivo exacto que `altaDeLugarAction`. Las dos redactan
  `NoEncontradoError` y `NombreDeCalleDuplicadoError` -el choque contra
  `calles_tenant_lugar_nombre_idx`, que tanto `crear` como `actualizar`
  traducen en `repositorioDeCallesSql`- y `altaDeCalleAction` ademas por
  un `lugarId` de otro municipio o inexistente, que `altaDeCalle.ts` lee
  bajo RLS antes de insertar (mismo patron que `padreId` en
  `altaDeLugarAction`).
- `ubicarCalleAction` (`territorio`, coordenadas de calles): el formulario
  sigue siendo un POST nativo aunque `SelectorDePunto` contenga la unica hoja
  cliente del mapa. Esa hoja solo escribe en los campos visibles `latitud` y
  `longitud`; si Leaflet o sus tiles fallan, el operador conserva el camino
  sin JavaScript. Redacta `NoAutorizadoError`, `NoEncontradoError` y
  `PuntoFueraDeYucatanError`.
- `darDeBajaCalleAction` (`territorio`): mismo motivo exacto que
  `darDeBajaLugarAction`. Redacta `NoAutorizadoError`, `NoEncontradoError`,
  `CalleConDomiciliosError` -una direccion la usa como calle o como
  transversal- y `CalleEnZonaError` -la calle pertenece a una zona activa y
  hay que quitarla de la zona primero-.
- `registrarMudanzaAction` (`territorio`, T7 de `territorio-direcciones`):
  `FormularioDeMudanza` renderiza la isla `SelectorDeDomicilioDeMudanza`
  (`"use client"`), pero esa isla llama a `buscarDomiciliosAction` -la
  accion por defecto de `ActionResult<T>`, no una excepcion de esta tabla- y
  solo escribe el `domicilioId`; el envio sigue siendo el POST nativo. Sin
  JavaScript queda el `<select>` del municipio del HTML inicial. Redacta
  `NoAutorizadoError`, `NoEncontradoError`, `MudanzaConcurrenteError` -dos
  mudanzas simultaneas de la misma persona chocan con
  `residencias_una_abierta_idx`- y `ResidenteDadoDeBajaError` -la persona
  esta dada de baja del padron, S2 de `persona-de-baja-coherente`-.
- `altaDeReporteAction` (`reportes`, rebanada 7): mismo motivo exacto que
  `altaDePersonaAction`. `FormularioDeAlta` renderiza la isla
  `SelectorDeUbicacionYTipo` + `ReportesSimilares` (`"use client"`), pero
  esa isla llama a `buscarSimilaresAction` -la accion por defecto de
  `ActionResult<T>`, no una excepcion de esta tabla-, no a
  `altaDeReporteAction`: el envio del formulario sigue siendo el POST
  nativo. Redacta `NoAutorizadoError`, `NoEncontradoError`,
  `UbicacionInvalidaError` y `ReportanteDadoDeBajaError`.
- `cambiarUmbralDeAtrasoAction` (`reportes`, S1 de `gestion-municipal`): el
  formulario de `/reportes/configuracion` es un `<form action>` nativo sin
  `"use client"` de por medio, y guarda un entero de 1 a 90 en
  `configuracion_de_reportes`. Redacta `NoAutorizadoError` -el aviso de
  permiso, que la pantalla ya muestra sin formulario- y `ValidacionError` -el
  numero fuera del rango-, y deja cualquier otra caida en el log con el
  mensaje generico. El `ayuntamiento_id` sale del contexto del servidor: el
  formulario no lo manda, y uno pegado a mano se ignora.
- `cambiarEstadoAction`/`asignarAreaAction` (`reportes`, rebanada 7): mismo
  motivo que `darDeBajaLugarAction`, cada boton de `AccionesDeReporte` su
  propio `<form>`. `cambiarEstadoAction` redacta `NoAutorizadoError`,
  `NoEncontradoError`, `ReporteCerradoError`, `TransicionInvalidaError`,
  `DuplicadoSinOriginalError` y `DuplicadoDeSiMismoError` -el vinculo de
  duplicado, decision 14 de `reportes-ciudadanos`- y
  `ReporteConObrasAbiertasError` -resolver o rechazar un reporte con obras
  planificadas o en ejecucion, S3 de `reportes-y-obras-coherentes`-; `asignarAreaAction`
  redacta `NoAutorizadoError`, `NoEncontradoError` y `ReporteCerradoError`.
- `corregirIntervencionAction` (`intervenciones`, rebanada 1): mismo motivo
  que `cambiarEstadoAction` —la de `reportes`, que es otra acción con el
  mismo nombre—; redacta `NoAutorizadoError`, `NoEncontradoError`,
  `ValidacionError` y el fallo de resolucion del tenant, sin exponer detalles.
  Desde T2 de `intervenciones-ux` redacta también `CalleFueraDelLugarError`
  con el mismo mensaje que el alta: la corrección solo exige que la calle
  cuelgue del asentamiento del lugar cuando **cambia** la ubicación, porque
  `reparentearLugar` mueve una colonia que ya tiene intervenciones escritas y
  esa pareja guardada se tiene que poder seguir corrigiendo.
  Desde T6 (S13) su formulario vive plegado en el panel de acciones, cambia
  solo la descripción y **no lleva `minLength`**: el mínimo se explica con
  `AYUDA_DE_DESCRIPCION` y lo exige el servidor con
  `MENSAJE_DESCRIPCION_CORTA`, los dos textos del alta, y el aviso de datos
  personales es el mismo `AvisoDePrivacidad`.
- `cambiarEstadoAction` (`intervenciones`, rebanada 1): **el nombre se repite
  entre dos módulos y son acciones distintas**; ésta redacta
  `NoAutorizadoError`, `NoEncontradoError`, `TenantNoResueltoError`,
  `ValidacionError`, `IntervencionCerradaError` y `TransicionInvalidaError`.
  Desde T6 (S12) redacta también `CancelacionSinConfirmarError`: cancelar pide
  una casilla —`name="confirmar"`, `required`— porque sin JavaScript no hay
  diálogo que pregunte antes, y el borde la vuelve a exigir, así que un POST a
  mano sin ella no cambia nada. Las demás transiciones no la piden.
- `altaDeIntervencionAction` (`intervenciones`, S1 de
  `intervenciones-trazabilidad`): mismo motivo que `altaDeLugarAction`, con el
  formulario de `/intervenciones/alta` -tipo, lugar, calle opcional, fecha de
  ocurrencia y descripcion-. Redacta `NoAutorizadoError`, `NoEncontradoError`
  -un lugar o una calle de otro municipio, que `registrarIntervencion` lee
  bajo RLS antes de insertar-, `CalleFueraDelLugarError` -la calle existe y es
  del municipio, pero cuelga del asentamiento de otro lugar (S6 de
  `intervenciones-ux`); lo responde `calleDelLugar` de
  `territorio/application/calleDelLugar.ts`-, `ValidacionError` y el fallo de
  resolucion del tenant. **El alta exige
  `puedeAdministrarIntervenciones`**, no `puedeEscribir`, que es con lo que
  `registrarIntervencion` autoriza la captura de mostrador: la bandeja
  programa y administra trabajo, y es la regla que fija S1.
  Desde T2 de `intervenciones-ux` el campo de Calle ofrece solo las calles del
  asentamiento del lugar elegido: lo acorta
  `SelectorDeCalleDelLugar` (`"use client"`), la isla que lee el `lugarId` del
  `<form>` por sus eventos y no envuelve la acción; sin JavaScript el
  `<select>` sale completo con un `<optgroup>` por asentamiento, y el envío es
  el mismo POST nativo.

  Desde T3 de `intervenciones-ux` (S7-S9), todo rechazo vuelve con lo
  capturado en una cookie httpOnly de 120 segundos y agrega a la URL solo un
  token opaco (`?borrador=`) -nunca la descripción, que es texto libre y no
  puede ir a los logs-. La página rellena el formulario con el borrador si el
  token coincide; el éxito borra la cookie. El mínimo de la descripción lo
  hace cumplir `MINIMO_DE_DESCRIPCION` (`FormularioDeAltaDeIntervencion.textos.ts`)
  en el servidor y se redacta con `MENSAJE_DESCRIPCION_CORTA`: el formulario
  no lleva `minLength`, porque su mensaje lo escribe el navegador y en su
  idioma. El mecanismo de la cookie es `src/shared/ui/borradorEnCookie.ts` y
  la forma del borrador, `src/modules/intervenciones/ui/borradorDeIntervencion.ts`.
- `programarObraAction` (`intervenciones`, S2 de
  `intervenciones-trazabilidad`): el `<form>` vive en el detalle del reporte y
  no pide ubicacion -se copia del reporte-. Redacta `NoAutorizadoError`,
  `NoEncontradoError`, `ReporteNoProgramableError` -el reporte ya esta
  `RESUELTO` o `RECHAZADO`-, `ValidacionError` y el fallo del tenant. Vuelve
  al detalle del reporte con `?obra=`, el id que devolvio el caso de uso y
  nunca uno del formulario; la pagina confirma con un `Aviso` y «Ver la
  obra» solo si ese id esta entre las obras que ya leyo bajo RLS para ese
  reporte (S16 de `intervenciones-ux`). Las obras que el reporte ya tiene
  las lista el detalle arriba del panel, y el formulario sigue ofreciendo
  una nueva (S5 de `reportes-y-obras-coherentes`). El
  formulario dice que la fecha sera hoy y que el lugar se copia del reporte
  (S17). Si el `reporteId` del formulario no es un uuid valido no hay
  detalle al que volver y el error va a `/reportes`.
- `corregirDomicilioAction`/`darDeBajaDomicilioAction` (`territorio`, Fase 2
  de direcciones editables): mismo motivo exacto que `renombrarCalleAction`,
  cada uno su `<form>` nativo. `corregirDomicilioAction` redacta
  `NoAutorizadoError`, `NoEncontradoError`, `TransversalRepetidaError` y
  `UbicacionIncoherenteError` -la colonia o la calle elegidas no pertenecen
  al asentamiento de la direccion-; `darDeBajaDomicilioAction` redacta
  `NoAutorizadoError`, `NoEncontradoError` y `DomicilioConResidentesError`
  -hay una residencia vigente y la direccion no se da de baja por debajo de
  ella-.
- `altaDeDomicilioAction`/`corregirDomicilioAction` (`territorio`, bloque de
  mostrador): el error sigue viajando por `redirect` + `?error=` con la
  misma lista blanca, y además, en el camino de error, la acción guarda lo
  capturado en una cookie httpOnly de vida corta y agrega a la URL solo un
  token opaco (`?borrador=`) -nunca la dirección, que no puede ir a los logs-.
  La página rellena el formulario sin JavaScript; el éxito borra la cookie.
  Ver `src/modules/territorio/ui/borradorEnCookie.ts`.
- Las cinco de zonas (`territorio`, rebanada B3u):
  `altaDeZonaAction`, `renombrarZonaAction`, `darDeBajaZonaAction`,
  `agregarCalleAZonaAction` y `quitarCalleDeZonaAction`. Mismo motivo que
  `altaDeLugarAction`, cada boton su `<form>` nativo y la zona sale de la
  URL, nunca del cliente. Las cinco redactan `NoAutorizadoError` y
  `NoEncontradoError`; el alta y el renombre tambien
  `NombreDeZonaDuplicadoError` -dos zonas activas del mismo asentamiento no
  comparten nombre, decision S6 del SDD-, y agregar calle tambien
  `CalleFueraDelAsentamientoError` -la calle es de otro asentamiento-.
  Quitar calle exige que la pertenencia exista: sin ella responde
  `NoEncontradoError`, no un exito silencioso.
- Las tres de `usuarios` (`administracion-de-usuarios`, S1 a S7):
  `altaDeUsuarioAction`, `restablecerContraseniaAction` y
  `darDeBajaUsuarioAction`. Mismo motivo que `altaDePersonaAction`: el
  listado no tiene isla cliente y cada boton de fila es su propio `<form>`
  nativo. Las tres redactan `NoAutorizadoError` y `NoEncontradoError` -un
  `usuarioId` de otro ayuntamiento responde 404, S7-; la de alta tambien
  `RolNoAsignableError` -solo `OPERADOR` y `CONSULTA`, S3- y
  `CorreoYaRegistradoError` -el choque contra `usuarios_tenant_email_idx` o
  `usuarios_tenant_email_lower_idx`, migracion `0024`-.

  **El rechazo del alta vuelve con lo capturado** (S6 de `usuarios-ux`).
  `altaDeUsuarioAction` guarda nombre, correo y rol en una cookie httpOnly de
  120 segundos -el mecanismo de `src/shared/ui/borradorEnCookie.ts`, la forma
  en `ui/borradorDeAltaDeUsuario.ts`- y la URL lleva solo el token opaco:
  `?error=<codigo>&borrador=<token>`. El nombre y el correo no van a la URL
  porque son datos de una persona y quedarian en el log de accesos; el
  borrador no lleva contraseña porque el alta no la captura. El alta que
  prospera descarta la cookie.

  **Ningun campo del alta lleva `required`, `minLength` ni `type="email"`**
  (S7 de `usuarios-ux`). Los tres hacen que el navegador conteste con su
  propio mensaje, en su idioma y antes de que el POST salga, y sin JavaScript
  no hay otro: el formulario se envia igual y el servidor redacta en español
  con sus propios codigos -`nombre-corto`, `correo-invalido`, `sin-rol`-. El
  minimo del nombre y esos dos textos viven en un solo archivo,
  `ui/FormularioDeAltaDeUsuario.textos.ts`, que es tambien la ayuda que se lee
  antes de escribir; el correo conserva el teclado de correo por
  `inputMode`, que no valida nada.

  **Nadie restablece su propia contraseña** (S1 de `usuarios-ux`). El
  listado no ofrece el boton en la fila propia y el caso de uso
  `restablecerContrasenia` la rechaza igual con
  `RestablecimientoPropioError`: esconder un boton no es autorizacion, y un
  POST a mano sigue llegando. `restablecerContraseniaAction` lo redacta como
  «No puede restablecer su propia contraseña.».

  **La baja exige confirmacion** (S12 de `usuarios-ux`).
  `darDeBajaUsuarioAction` pide el campo `confirmar=si`, que llega de una
  casilla `required` del `<form>` cuyo texto nombra a la persona —«Confirmo
  dar de baja a …»—, y lo vuelve a exigir en el servidor con
  `BajaSinConfirmarError` (`modules/usuarios/domain/errores.ts`) antes de
  llamar al caso de uso: sin la casilla no cambia nada, no hay traza en
  bitacora y la cuenta sigue activa. Una baja sin ella responde «Para dar de
  baja a la persona, marque la casilla de confirmación.».

  **El aviso de la baja no vuelve a anunciarse al recargar** (S13 y S14 de
  `usuarios-ux`; **este es el unico lugar donde esto se cuenta**). La baja
  responde `/usuarios?aviso=<token>&ok=baja`: el nombre y la fecha de la
  persona **no viajan en la URL** -son datos personales, y la URL queda en el
  historial y en el log de accesos-, viaja un `usuarioId` en una cookie
  httpOnly de 120 segundos, y el nombre y `bajaEn` los pone la pantalla desde
  el listado que esa misma peticion leyo bajo RLS. Es el mismo transporte de
  un solo uso que el de `?clave=`, con su propio par de nombres: la cookie
  `aviso-de-usuarios`, la cabecera `x-xula-aviso-de-usuarios` y
  `avisoATrasladar` en `src/modules/usuarios/ui/avisoEnTransito.ts`. Las dos
  cabeceras se borran de la peticion entrante en `proxy.ts` antes de escribir
  las suyas (`proxyTraslados.ts`, `CABECERAS_DE_TRASLADO`): sin eso, una
  cabecera inventada mas un `?aviso=` inventado anunciarian una baja que no
  ocurrio. Consumida la cookie, recargar o volver con el boton de atras no
  encuentra nada que anunciar; por eso `avisoDeConfirmacion` ya no tiene
  texto para `?ok=baja` y un `?ok=baja` escrito a mano no anuncia nada.

  **Con JavaScript el proxy solo no alcanza, y es el mismo hueco que cerro
  T2 para la clave.** El primer pintado es el render sintetico del
  `redirect` de la Server Action, y el `Set-Cookie` de ese borrado el
  navegador no lo guarda: la cookie sobrevive y una recarga inmediata —un GET
  nuevo con el mismo `?aviso=`— vuelve a pintar el aviso (lo encontro el
  E2E). Por eso el aviso monta `DescartarAvisoAlMostrar`: deja la URL sin
  `aviso` ni `ok` con `window.history.replaceState` y borra la cookie con un
  `POST` a `/usuarios/aviso`, un Route Handler y no una Server Action —una
  Server Action que toca cookies redibuja la ruta sin la cabecera del
  proxy—. Los dos `POST` comparten borde en
  `src/modules/usuarios/ui/routeDeDescarte.ts` (`responderConToken`). Sin
  JavaScript el proxy sigue siendo el unico que la consume.

  **La contraseña temporal no vuelve por `?clave=`** (S4 de
  `administracion-de-usuarios`, S9 de `usuarios-ux` y S4 de
  `usuarios-seguridad`; **este es el único lugar donde esto se cuenta**: los
  demás archivos apuntan acá). El redirect lleva solo un token opaco y la
  clave viaja en una cookie httpOnly de 120 segundos. Lo que cambia entre los
  dos caminos es **quién puede guardar el HTML**:

  - **Sin JavaScript**, que es una navegación de documento, el proxy es el
    único que la consume: pasa la cookie a la cabecera
    `x-xula-clave-mostrada` y la borra en la misma respuesta, así que la
    tarjeta se pinta entera en ese HTML una sola vez.
  - **Con JavaScript** el primer pintado es un payload del router, y el
    router **lo guarda y lo reutiliza al volver con «Atrás»** («Client
    Cache», glosario de Next 16: «Pages are not cached by default but are
    reused during browser back/forward navigation»). Por eso en esa petición
    —la que el cliente marca con `rsc: 1`— el proxy **no** consume la cookie:
    la pantalla recibe el token, la tarjeta la pinta la isla
    `ClaveTemporalAlMostrar` y la clave llega por un `POST` a
    `/usuarios/clave-temporal` que la **entrega y borra la cookie en el mismo
    viaje**, con `cache-control: no-store`. Salir sin pulsar «Ya la anoté» y
    volver con «Atrás» restaura el payload sin la clave; la isla la vuelve a
    pedir, la cookie ya no existe y la pantalla cae al estado «ya no se puede
    mostrar» de S11 con el botón de restablecer.

  El `POST` es un Route Handler y no una Server Action por el hallazgo C1:
  una Server Action que toca cookies obliga a Next a redibujar la ruta en la
  misma respuesta —«A single response carries data and UI», guía de Server
  Actions— y ese redibujo ya no trae la cabecera del proxy, así que la clave
  desaparecía ~300 ms después de mostrarse. Con el Route Handler la entrega no
  redibuja nada.

  La URL la limpia `DescartarClaveAlMostrar` al pintar: deja la tarjeta sin
  `clave` ni `ok` con `window.history.replaceState`, que Next integra en su
  router —«Native History API», guía de navegación—, así que recargar o volver
  atrás ya no lleva el token y no hay nada que volver a mostrar. No
  toca cookies: sin JavaScript las borra el proxy en la misma respuesta y con
  JavaScript las borra la entrega del `POST`. Con JavaScript la clave se queda
  en pantalla hasta que la operadora pulsa «Ya la anoté»; sin JavaScript
  también, porque la tarjeta no depende de nada que se borre solo.

  La pantalla lee la cabecera, nunca la cookie -nunca en la URL, que queda en
  el historial del navegador y en el log de accesos del servidor-. Ver
  `src/modules/usuarios/ui/claveMostradaEnTransito.ts` y
  `src/modules/usuarios/ui/ClaveTemporalAlMostrar.tsx`; S4 de
  `odd/tasks/administracion-de-usuarios.md`, S2 de
  `odd/tasks/pendientes-fase-0.md` y S4 de
  `odd/tasks/usuarios-seguridad.md`.

  **La recarga también necesita saber de quién era la clave** (S11). La
  cookie de la clave ya no está —la consumió el proxy o la entrega del
  `POST`—, así que el `usuarioId` y el token van
  además en una cookie propia de 120 segundos que nadie consume —ese estado
  **es** la recarga— y que la pantalla busca en el listado que leyó bajo RLS
  para preguntar si esa persona aún se puede restablecer
  (`permisosDeCuenta`, S1 y T3) antes de ofrecer el botón. La borra «Ya la
  anoté». Ver `src/modules/usuarios/ui/destinatarioDeLaClave.ts`.
- `reactivarUsuarioAction` (`usuarios`, S3 de `usuarios-seguridad`): el
  `<form>` de la sección «Cuentas de baja» (`SeccionDeBajas.tsx`), uno por
  fila. Mismo motivo que `darDeBajaUsuarioAction`: sin hoja cliente de por
  medio, el envío es el POST nativo y anda sin JavaScript.

  **Reutiliza el transporte del restablecimiento, no uno propio.** La acción
  genera la temporal, `reactivarUsuario` guarda su hash con la marca
  `clave_temporal_en` en la misma transacción que limpia `baja_en`, revoca
  las sesiones y escribe la bitácora `REACTIVAR_USUARIO`, y la clave llega a
  la pantalla solo por la cookie httpOnly y la cabecera del proxy, con la
  tarjeta de «Ya la anoté» y `motivo=reactivacion` —que es lo que hace que el
  título diga «Contraseña temporal de reactivación»—. Por eso la clave
  anterior deja de servir y no hay una segunda vía de entrada.

  **Pide `confirmar=si` como la baja**, y por la misma razón: reactivar deja a
  alguien adentro del panel con una clave que la operadora va a dictar, y sin
  JavaScript no hay diálogo que pregunte antes. El borde lo vuelve a exigir
  (`ReactivacionSinConfirmarError`) antes de llamar al caso de uso. Redacta
  `NoAutorizadoError`, `NoEncontradoError` —un `usuarioId` de otro
  ayuntamiento, S7, que además nunca llega a tocarse—, `CuentaActivaError`
  (la cuenta ya estaba activa) y `clave-no-mostrada-reactivacion` cuando la
  cuenta sí volvió pero la clave no se pudo guardar.
- `descartarClaveMostradaAction` (`usuarios`, S9 de `usuarios-ux`): el
  `<form>` de «Ya la anoté» de la tarjeta de la clave —`TarjetaDeClave`, la
  pinte el servidor sin JavaScript o la isla `ClaveTemporalAlMostrar` con
  JavaScript—. Mismo motivo que `darDeBajaUsuarioAction`: el envío es el POST
  nativo y anda sin JavaScript; con JavaScript React lo manda por la acción.
  Valida el token con Zod, borra la cookie solo si coincide con la guardada y
  vuelve al listado **sin el token en la URL** —por eso el destino no lleva
  `ok`: no hay nada que confirmar, la operadora acaba de decir que ya la
  anotó—.
- `cambiarContraseniaPropiaAction` (`usuarios`, S2 de
  `usuarios-seguridad`): el `<form>` de la pantalla de cambio obligatorio,
  en `src/app/(acceso)/cambiar-contrasenia/` —fuera de `(panel)` a
  propósito: mientras la temporal esté puesta no hay ninguna otra pantalla
  que ofrecer, y colgarla del layout que manda hacia ella sería un redirect
  a sí mismo—. Mismo motivo que `altaDePersonaAction`: no hay ninguna hoja
  cliente de por medio, así que anda igual sin JavaScript. **No recibe el
  usuario ni el ayuntamiento**: los resuelve `contextoDeCambioDeClave()`,
  que devuelve `null` cuando la cuenta ya tiene su clave propia o está dada
  de baja, así que un POST a mano sin sesión no cambia nada. Redacta
  `no-coincide`, `corta`, `repetida` y el genérico, y la contraseña no viaja
  nunca en la URL ni al log: solo el código. Ver
  `src/modules/usuarios/ui/mensajesDeCambioDeClave.ts`.

  **Es el único camino para cambiar una clave.** El autoservicio de Better
  Auth no compite: `POST /api/auth/change-password` está apagado
  (`disabledPaths`, `configuracion.ts`) porque escribía el hash dejando la
  marca de S1 puesta y sin bitácora, y `POST /api/auth/update-user` se
  rechaza con la marca puesta (`autoservicio.ts`). Los dos casos tienen su
  prueba de integración en `src/shared/auth/autoservicio.integration.test.ts`.
- Las cuatro de `flotilla` (`odd/tasks/flotilla.md`, S3, S4 y S8):
  `altaDeVehiculoAction`, `darDeBajaVehiculoAction`, `altaDeChoferAction` y
  `darDeBajaChoferAction`. Mismo motivo que `altaDeLugarAction`: ninguna hoja
  cliente de por medio, el envio es el POST nativo. La URL lleva un **codigo**
  del catalogo cerrado de `ui/mensajesDeFlotilla.ts` y la pantalla pone la
  oracion, mismo criterio que `marca`; `codigoDeError` traduce
  `NoAutorizadoError`, `NoEncontradoError`, `NumeroEconomicoDuplicadoError`
  -dos activos con el mismo numero, `vehiculos_numero_activo_idx`- y
  `ViajeAbiertoError` -la unidad tiene un viaje sin regreso y no se da de
  baja-, y deja cualquier otra caida en el log con el generico. Las dos bajas
  **exigen `confirmar=si`**: la casilla `required` de `BajaDeRegistro` es la
  unica confirmacion sin JavaScript y el borde la vuelve a pedir
  (`sin-confirmar`). Los campos del alta no llevan `required` ni `min`, por
  la misma razon que el alta de usuarios: el mensaje lo escribiria el
  navegador.
- `corregirVehiculoAction`/`corregirChoferAction` (`flotilla`, S3 y S4):
  mismo motivo y mismo catalogo que las cuatro de arriba, con los campos del
  alta llenos. El id va en un campo oculto y se valida como uuid; sin uno
  valido no hay formulario al que volver y caen al listado. El rechazo vuelve
  a `/corregir`, salvo `NoEncontradoError`, que cae al listado: ese formulario
  responde 404 para un registro de baja y el mensaje se perderia. El exito
  vuelve a la ficha de la unidad o al listado de choferes.
  Redactan `NoAutorizadoError`, `NoEncontradoError` -de otro municipio o de
  baja- y, la de vehiculo, `NumeroEconomicoDuplicadoError`. **El odometro
  inicial no se corrige**: el esquema no lo lee y el caso de uso no lo recibe,
  porque es el punto del que parte cada viaje.
- `registrarSalidaAction`/`registrarRegresoAction` (`flotilla`, S5 y S6):
  mismo motivo y mismo catalogo que las cuatro de arriba. Las capturan
  `OPERADOR` y `ADMIN_MUNICIPAL` (`puedeEscribir`). Ninguna recibe la hora:
  la salida toma el `now()` del `INSERT` y el regreso el del `UPDATE`. La
  salida redacta ademas `VehiculoDeBajaError`, `ChoferDeBajaError`,
  `ViajeAbiertoError` y `KmDeSalidaMenorError` -menos km que el ultimo
  conocido de la unidad-; el regreso, `ViajeCerradoError` y
  `KmDeLlegadaMenorError`. El rechazo vuelve al formulario
  (`/flotilla/salida` o `/flotilla/viajes/[id]/regreso`); sin un `viajeId`
  valido no hay regreso al que volver y cae a `/flotilla`.
- `registrarSalidaAction`/`registrarRegresoAction`/`registrarCargaAction`
  (`flotilla`, fotos de `odd/tasks/captura-de-chofer.md`, S2): los tres
  formularios llevan `CampoDeFoto` (`"use client"`), la foto del odómetro y,
  en la carga, la del ticket. Esa hoja no envuelve la acción ni lee su
  retorno: reemplaza en el mismo `<input type="file">` la foto elegida por
  una reducida a 1600 px, y el envío sigue siendo el POST nativo. Sin
  JavaScript viaja la original, hasta 8 MB. La foto es opcional en el
  palacio; redactan además `FotoInvalidaError` (`foto-muy-pesada`,
  `foto-no-es-imagen`) y `FotoNoGuardadaError` (`foto-no-guardada`, nada de
  la captura se guarda).
- `asignarPinAction` (`flotilla`, S4 de `odd/tasks/captura-de-chofer.md`):
  el `<form>` de «PIN para capturar desde el celular», debajo de la
  corrección del chofer. Mismo motivo que `corregirChoferAction`: ninguna
  hoja cliente de por medio. Solo `ADMIN_MUNICIPAL`; el PIN no lleva
  `required` ni `pattern` (el mensaje lo escribiría el navegador) y el
  servidor lo valida con `validarPin`: redacta `pin-invalido` -no son cuatro
  números- y `pin-facil` -iguales o seguidos-, además de `NoAutorizadoError`
  y `NoEncontradoError`, que cae al listado. Guarda solo el hash argon2id y
  el PIN no viaja en la URL ni al log. El éxito vuelve al listado, que dice
  «Con PIN» o «Sin PIN» y nunca el PIN.
- `salidaDelChoferAction`/`regresoDelChoferAction`/`cargaDelChoferAction`
  (`flotilla`, S5 de `odd/tasks/captura-de-chofer.md`): los tres `<form>` de
  `/chofer/[vehiculoId]`, la pantalla **sin sesión** que abre el QR de la
  unidad. Mismo motivo que `registrarSalidaAction`: la única hoja cliente es
  `CampoDeFoto`, que no envuelve la acción, y el envío es el POST nativo;
  la pantalla anda sin JavaScript. El municipio sale del subdominio
  (`exigirAyuntamiento`), nunca del formulario; el chofer y su PIN sí vienen
  del formulario y los verifica `capturaDeChofer` contando solo los fallos
  (`limitarFallos`, 5 por chofer y 20 por IP cada 15 minutos). Las fotos son
  obligatorias y se revisan antes que el PIN. Redactan `sin-chofer`,
  `pin-incorrecto` -también un chofer de baja, sin PIN o de otro municipio:
  desde afuera no se distinguen-, `demasiados-intentos`, `falta-foto`,
  `falta-foto-ticket`, `sin-viaje-abierto` y las mismas reglas de km, folio y
  viaje abierto que el palacio. Todo vuelve a `/chofer/[vehiculoId]`; sin un
  `vehiculoId` válido no hay pantalla y cae a `/chofer`, que es 404. La
  bitácora queda sin actor -el chofer no es usuario- con acciones `*_POR_CHOFER`,
  y la fila guarda `registrado_por_chofer_id` o, en el regreso,
  `regreso_por_chofer_id`.
- `registrarCargaAction`/`anularCargaAction` (`flotilla`, S2-S5 de
  `odd/tasks/combustible.md`): mismo motivo y mismo catalogo que las de
  viajes. La carga la capturan `OPERADOR` y `ADMIN_MUNICIPAL`
  (`puedeEscribir`), no recibe la hora y acepta los litros con coma o punto
  y hasta dos decimales; redacta ademas `VehiculoDeBajaError`,
  `KmDeCargaMenorError` y `FolioDeCargaDuplicadoError`, y el rechazo vuelve
  a `/flotilla/combustible/carga`. La anulacion la pide solo
  `ADMIN_MUNICIPAL` desde la ficha de la unidad, **exige `confirmar=si`**
  (`anular-sin-confirmar`) y vuelve a esa ficha; el `vehiculoId` del
  formulario solo elige la ficha, la carga se busca por su id bajo RLS. Sin
  un `vehiculoId` valido cae a `/flotilla/combustible`.
- `cambiarColoresAction`/`restablecerColoresAction` (`marca`, S1-S8 de
  `odd/tasks/marca-colores.md`): mismo motivo que `altaDePersonaAction`, y
  **ninguna hoja cliente de la pantalla envuelve ninguna de las dos**.
  `MuestraDeColores` repinta un botón, un encabezado y el acento de ejemplo
  mientras se elige: escucha los `input` y `change` del
  `<form>` que la contiene y lee `FormData`, y no envuelve la acción ni
  dibuja un solo campo. Sin JavaScript, el envío es el POST nativo y los
  colores se guardan igual. Las dos redactan con el catálogo cerrado de
  `src/modules/marca/ui/mensajesDeMarca.ts`: `NoAutorizadoError` -el aviso
  de permiso- y el fallo genérico que se queda en el log, y
  `cambiarColoresAction` también `ValidacionError` -el color no es un color
  medible-. Ninguna
  devuelve el mensaje de la excepción, y la URL lleva el **código** de la
  oración, no la oración (S4 de `marca-exportacion-ux`): la pantalla traduce
  y un `?error=` que no está en el catálogo no pinta nada.
  `restablecerColoresAction` recibe un único campo, `ambito=colores`, para
  que un formulario viejo en una pestaña abierta no dispare otro
  restablecimiento el día que `/marca` tenga el suyo, y **exige `confirmar=si`** (S2): el `required` de la casilla
  es la única confirmación que existe sin JavaScript y la acción la vuelve a
  exigir con `RestablecimientoSinConfirmarError` antes del caso de uso, así
  que sin ella no se escribe una fila. Su código es
  `restablecimiento-sin-confirmar` y su oración, «Para restablecer los
  colores, marque la casilla de confirmación.».
- `cambiarEscudoAction` (`marca`, S6, S8 y S9 de `marca-exportacion-ux`): es
  el `action` de un `<form>` nativo con el archivo adentro, no de un
  `useActionState`. El `method` y el `multipart/form-data` no se escriben:
  React los pone solo cuando el `action` es una función y avisa si además se
  los pasa (`react-dom-server.node.development.js:2332` en 19.2.8). Sin
  JavaScript el navegador manda el POST con el archivo adentro; antes era una
  hoja cliente que armaba el `FormData` en un `onSubmit` y sin JavaScript el
  envío se perdía en un `GET` sin archivo ni mensaje (E1). Por eso **no
  devuelve `ActionResult<T>`** —no hay componente cliente que lo lea— y el
  rechazo viaja como código del catálogo
  `escudo-*` de `mensajesDeMarca.ts`, que la pantalla traduce junto al campo;
  el mensaje es el mismo con y sin JavaScript y nunca es el texto de la
  excepción. La respuesta es una navegación nueva, así que el campo vuelve
  vacío y el archivo rechazado no queda elegido. Los requisitos del archivo
  —PNG, hasta 1 MiB, entre 80x80 y 2048x2048 píxeles, que es lo que
  `domain/png.ts` acepta— están a la vista antes de elegirlo y atados al
  campo por `aria-describedby`. El archivo sigue yendo al almacén de objetos
  por `cambiarEscudo` y `almacenR2` (regla 10); esta acción no escribe
  ningún archivo en el contenedor.

  **La hoja cliente es el campo, no la acción.** `CampoDeArchivoDeEscudo`
  dibuja el `<input>` y su error, y rechaza en el navegador un archivo de más
  de 1 MiB con la misma oración del catálogo: no envuelve la acción ni lee su
  retorno, y sin JavaScript el envío sigue siendo el POST nativo. Hace falta
  porque el transporte de Next corta el cuerpo en 10 MB
  (`next.config.ts`) y un archivo mayor nunca llega a la acción: con
  JavaScript se descarta antes de salir; **sin JavaScript** el corte lo
  responde el framework —«Internal Server Error», en inglés— porque no hay
  render de la aplicación que un `error.tsx` pueda interceptar. Entre 1 MiB
  y 10 MB, sin JavaScript, el archivo sí llega y la acción lo rechaza con su
  mensaje; arriba de 10 MB esa mitad sigue sin resolver.
- `quitarEscudoAction` (`marca`, S7 de `marca-exportacion-ux`): el
  `<form>` de «Quitar escudo», adentro de la fila del escudo de `/marca`.
  Mismo motivo que `cambiarEscudoAction` —sin componente cliente que lea un
  `ActionResult<T>`—, y **exige `confirmar=si`**: el `required` de la
  casilla es la única confirmación que existe sin JavaScript y la acción la
  vuelve a exigir con `QuitarEscudoSinConfirmarError` antes del caso de uso,
  así que sin ella no se escribe una fila ni se toca el objeto guardado. Un
  campo `ambito=escudo` cerrado dice qué se quita, para que un formulario
  viejo en una pestaña abierta no dispare otra cosa. Redacta
  `NoAutorizadoError` —`sin-permiso`—, `quitar-sin-confirmar` y
  `escudo-no-quitado`; el éxito es `escudo-quitado`. Quita la referencia de
  `ayuntamientos.marca` con la misma escritura que la subida y **después**
  el objeto del almacén (`quitarEscudo` y `almacenR2`, regla 10), así que la
  banda del layout cae a su estado sin escudo. Sin escudo guardado, la fila
  no ofrece el botón y un POST a mano no cambia nada: el caso de uso lo
  resuelve sin error.

**Una segunda no entra sin agregarse a esta tabla**, misma razón que la
excepción de catálogos de plataforma: una excepción que vive solo en un
comentario de código es indistinguible de un olvido.

### La única excepción: lectura no bloqueante invocada desde cliente

Una Server Action puede devolver su tipo directo en vez de `ActionResult<T>`
**solo** si (a) la invoca directamente un componente `"use client"` -no un
`<form action>`- y (b) no existe ningún error de negocio que redactar para
la operadora: sin rol que exigir, sin escritura que pueda rechazarse, y el
spec exige explícitamente que la función sea "nunca bloqueante". Sin esas
tres condiciones juntas, la acción vuelve a `ActionResult<T>`. Hoy hay una:

- `sugerirDuplicadosAction` (`padron`, rebanada 4): `SugerenciaDeDuplicados`
  la llama directo, no por `<form>`. Es sugerencia informativa mientras se
  escribe -catálogo de personas parecidas-, nunca falla de forma que la
  operadora deba enterarse: valida con Zod, resuelve el contexto y atrapa su
  propia caída de infraestructura, así que ante cualquier tropiezo devuelve
  lista vacía en vez de un `ActionResult<T>` con éxito o error que nadie va
  a mostrar como error.

**Una segunda no entra sin agregarse a esta lista**, mismo motivo que la de
arriba.

---

## Datos personales

Categorías cerradas, nunca `string`, en: motivo de apoyo de traslado, tipo
de asunto del juzgado, tipo de apoyo social.

Un diagnóstico o un pleito familiar en un campo abierto es dato sensible
sin protección, sin importar cómo se llame el módulo.

**En logs no va nunca:** nombre, CURP, domicilio, motivo de traslado, tipo
de asunto del juzgado, programa de apoyo. Un log no tiene RLS ni bitácora
de acceso. Se referencia por ID.

---

## Fecha y hora

- Columnas de momento: `timestamptz`, en UTC.
- Fecha civil (la del calendario, la que ve una persona) siempre por
  `shared/lib/fecha`, que resuelve en `America/Merida`.
- **Nadie llama `getFullYear()`, `getMonth()` ni `getDate()`
  directamente.** El servidor corre en UTC: una constancia emitida el 31 de
  diciembre a las 19:00 hora local caería con el año siguiente en el folio.

---

## Métricas

| Métrica | Límite |
|---|---|
| Líneas por función | ≤ 30 |
| Líneas por archivo de código | ≤ 200 |
| Profundidad de anidación | ≤ 3 |
| Parámetros por función | ≤ 3 (más, va objeto) |

`pnpm reglas` verifica dos de estas cuatro —Líneas por archivo y Parámetros
por función— porque un patrón las decide en milisegundos. Las otras dos
quedan con el revisor de IA: medir el cuerpo de una función o su profundidad
de anidación pide parsear TypeScript y contar llaves, no un patrón. Los
archivos que ya pasaban las 200 líneas antes de que la métrica entrara al
verificador están listados en `scripts/reglas/reglas/metricas.ts` y bajan a
medida que se parten.

**Líneas por función, en un componente de `ui` con JSX, cuenta la lógica:
hooks, handlers, cálculos previos al `return`. No cuenta el árbol que
`return (...)` arma.** Un componente entero rara vez es una decisión: es
la vista de una, y esa vista tiene el largo que tiene el layout que
describe. Entró el 2026-09-03 porque la regla, tomada al pie de la letra,
marcaba prácticamente cada componente de `territorio/ui` y `shared/ui` en
la misma revisión —no treinta hallazgos, sino la regla sin esta excepción.
La lógica adentro de un componente (un `useMemo` de treinta líneas, un
handler con anidación) sigue midiendo igual que en cualquier otro archivo:
la excepción es sobre el marcado, no sobre el componente entero.

**Y en cualquier función, la cuenta es de código, no de comentario.** La
métrica mide complejidad -cuanto hay que sostener en la cabeza para leer
una funcion-, y un comentario la baja, no la sube. Cortar un comentario
que pasa el filtro 4 para bajar una funcion de 30 lineas es el mismo error
que podar por porcentaje, que la seccion de Comentarios ya prohibe: mata
primero los comentarios largos, que son justo los que cargan un hecho que
no esta en ningun otro lado.

---

## Nomenclatura

- Dominio en español (`constancia`, `padron`, `apoyoTraslado`), andamiaje
  técnico en inglés (`domain`, `repository`, `useCase`).
- Sin acentos ni eñes en identificadores: `campanias`, `montoMinimo`.
- Interfaces sin prefijo `I`.
- Booleanos con `is`/`has`/`should`/`can`.
- IDs tipados con marca, no `string` suelto.
- Uniones de strings, no `enum` de TypeScript.

---

## Comentarios

Un comentario no tiene CI. El día que deja de ser cierto nada falla: sigue
ahí, afirmando con autoridad algo que ya no pasa. Por eso se escribe el que
carga algo que ningún test puede cargar, y solo ese.

Cinco filtros, en orden. El primero que dispara decide:

1. **¿Reformula el código?** → hallazgo. Se borra.
2. **¿Describe comportamiento?** → hallazgo. Es un test, no un comentario.
3. **¿Ya está dicho en otro archivo?** → hallazgo. Queda en uno, el resto
   apunta ahí.
4. **¿Trae un hecho de afuera del archivo** —línea de un bundle,
   comportamiento de Postgres, regla de negocio— **o documenta una
   ausencia?** → NO es hallazgo, por largo que sea. Es su único hogar.
5. **¿Cita una versión o una línea de un paquete?** → hallazgo si no lleva
   la versión al lado.

---

## Qué NO es hallazgo

No marques:

- **Un comentario largo que pasa el filtro 4.** El código no puede explicar
  por qué una columna NO existe, ni por qué un `unique` de una librería
  nunca llega a Postgres. Ese comentario es la única copia de ese hecho:
  marcarlo por extenso o por densidad borra lo que no está en ningún otro
  lado. Se marca por reformular, duplicar o afirmar sin test — nunca por
  largo. La proporción de comentarios de un archivo **no** es hallazgo.
- **El comentario que le da sentido a una aserción.** En un test,
  `expect(page).toHaveURL("/padron/alta")` no dice por qué eso prueba algo;
  lo dice el comentario de al lado —"el alta exitosa vuelve al listado"—,
  que trae una conducta que **no** está en ese archivo. Es filtro 4, no
  filtro 1: se marca si repite lo que la aserción ya dice, nunca si aporta
  el hecho que la vuelve legible. La mitad que reformula se corta; la que
  informa se queda.
- **La ausencia de un archivo que no está en el diff.** Ves el diff, no el
  repositorio. Un test de aislamiento, un esquema o una migración pueden
  existir en un commit anterior de esta misma rama y no aparecer acá. Si
  falta algo obligatorio *en un archivo que sí estás viendo*, marcalo; si lo
  que falta es un archivo entero, escribilo como "no lo veo en el diff" y no
  como "no existe". La diferencia importa: lo segundo se corrige duplicando
  lo que ya estaba.
- Preferencias de estilo que Biome ya formatea
- Falta de abstracción especulativa. La duplicación es más barata que la
  abstracción equivocada: se duplica la primera vez, se aguanta la segunda,
  se abstrae la tercera.
- Ausencia de manejo de casos que el roadmap declara fuera de alcance
  (cobros, CFDI, contabilidad, nómina, cálculo de plazos del juzgado)
- Capas o patrones que no resuelven un problema que ya existe

La arquitectura existe para resolver problemas, no para crear trabajo
extra. **Sugerir sobre-ingeniería es un hallazgo tan malo como no ver un
bug.** La única excepción es el aislamiento entre tenants: ahí se agregan
capas de más a propósito, porque el modo de falla no admite segundas
oportunidades.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
