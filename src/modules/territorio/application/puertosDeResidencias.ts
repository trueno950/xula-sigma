import type { ContextoActual } from "@/shared/auth/contexto";
import type { AyuntamientoId } from "@/shared/tenancy/ayuntamientoId";
import type { TransaccionTenant } from "@/shared/tenancy/withTenant";
import type { CalleId, DomicilioId, LugarId, ResidenciaId } from "../domain";

/**
 * Puertos de la rebanada de residencias, separados de `puertos.ts`
 * (hallazgo de GGA en la revision de esta rebanada: "Lineas por archivo de
 * codigo <= 200" — `puertos.ts` llego a 288). Mismo criterio de recorte
 * que cualquier otro split por area: lugares/calles/domicilios quedan en
 * `puertos.ts`, residencias aca.
 *
 * `personaId` es `string`, no el `PersonaId` de `padron` (otro hallazgo de
 * GGA en esta misma revision): ese tipo vive en `padron/domain` y traerlo
 * aca -aunque sea `import type`- es el antipatron 8 de `AGENTS.md`, el
 * mismo que ya documenta `esquema.ts` (design.md decision 4). `territorio`
 * no valida ni interpreta este uuid; la unica frontera que puede
 * convertirlo es el adaptador `lectorDePersonasPorPadron.ts`, porque es el
 * que de verdad llama a las funciones tipadas de `padron`.
 */
export type DatosDeAperturaDeResidencia = {
  ayuntamientoId: AyuntamientoId;
  personaId: string;
  domicilioId: DomicilioId;
  desdeEn: string;
};

export type ResidenciaGuardada = {
  id: ResidenciaId;
  personaId: string;
  domicilioId: DomicilioId;
  desdeEn: string;
  hastaEn: string | null;
  creadoEn: Date;
  /**
   * Resuelto con un `JOIN` a `domicilios` en la misma consulta de
   * `historialDe` (design.md seccion 8, "El camino de lectura del
   * colapso"): evita que el historial de una persona necesite una consulta
   * por fila para poder mostrar donde vivio.
   */
  domicilio: { calleId: CalleId; lugarId: LugarId; numero: string | null };
};

/**
 * `cerrarAbiertas`/`abrir` son las dos mitades de `registrarMudanza`
 * (design.md seccion 8): una transaccion, una traza por escritura.
 * `cerrarAbiertas` recibe todas las identidades que colapsan en la persona
 * (`LecturaDePersonas.identidadesDe`): `fusionarPersonas` no toca
 * `residencias`, asi que la perdedora puede conservar una residencia
 * abierta que solo una mudanza posterior cierra. Devuelve los ids cerrados,
 * vacio en la primera mudanza registrada.
 *
 * `abrir` traduce el choque con `residencias_una_abierta_idx` a
 * `MudanzaConcurrenteError` (`domain/erroresDeResidencias.ts`).
 *
 * `historialDe` recibe la lista completa de ids que colapsan en una
 * identidad fusionada (`LecturaDePersonas.identidadesDe`) y hace un solo
 * `WHERE persona_id IN (…)`: la "residencia vigente" la elige quien llama
 * -primera fila con `hastaEn` null en el orden `desdeEn DESC, creadoEn
 * DESC`- porque no hay escritura que reconciliar (design.md seccion 8, "El
 * camino de lectura del colapso").
 *
 * `residentesDe` recibe ids de `domicilios` ya resueltos por el subarbol de
 * `RepositorioDeDomicilios.porLugarYSubarbol` y filtra `residencias` por
 * `domicilioId IN (…) AND hastaEn IS NULL` con el builder de Drizzle. Nunca `sql\`…\``: una plantilla que
 * mencione `persona_id` o `residencias` dispara `identidadPorPuerto.test.ts`
 * (design.md seccion 5), y esta consulta necesita las dos cosas.
 */
export type RepositorioDeResidencias = {
  cerrarAbiertas(
    tx: TransaccionTenant,
    identidades: readonly string[],
    hastaEn: string,
  ): Promise<readonly ResidenciaId[]>;
  abrir(
    tx: TransaccionTenant,
    datos: DatosDeAperturaDeResidencia,
  ): Promise<ResidenciaId>;
  historialDe(
    tx: TransaccionTenant,
    identidades: readonly string[],
  ): Promise<readonly ResidenciaGuardada[]>;
  residentesDe(
    tx: TransaccionTenant,
    domicilioIds: readonly DomicilioId[],
  ): Promise<readonly string[]>;
};

/**
 * Puerto propio de `territorio` sobre la lectura compuesta de `padron`
 * (design.md seccion 6). `id` es `string`, no el `PersonaId` de `padron`
 * -mismo motivo que `DatosDeAperturaDeResidencia.personaId` arriba-.
 * **Sin `tx` en la firma, a proposito**: el adaptador
 * (`infrastructure/lectorDePersonasPorPadron.ts`) llama a los casos de uso
 * de `padron`, que abren su propio `withTenant`. Si `territorio` lo
 * invocara desde adentro de su propia transaccion seria un `withTenant`
 * anidado — con `DB_POOL_MAX=1` en integracion se traba, y en produccion
 * consume dos conexiones del pool por operacion. Por eso
 * `registrarMudanza`/`historialDeResidencias` lo llaman **antes** de abrir
 * `withTenant`, nunca adentro.
 */
export type LecturaDePersonas = {
  terminalDe(id: string): Promise<string | null>;
  identidadesDe(id: string): Promise<readonly string[]>;
};

export type ResidenteDeDomicilio = {
  personaId: string;
  nombreCompleto: string;
};

/**
 * Hermano de `LecturaDePersonas`, con la misma restriccion: sin `tx`, se
 * llama fuera de `withTenant`. `personaId` es la identidad terminal -la
 * ganadora de una fusion-, asi que dos ids que colapsan devuelven el mismo.
 * `null` cuando el padron no resuelve el id.
 */
export type LecturaDeResidentes = {
  residenteDe(id: string): Promise<ResidenteDeDomicilio | null>;
};

/**
 * La baja de una persona del padron con el `tx` de este modulo, para cerrar
 * su residencia en la misma transaccion (S1 de `persona-de-baja-coherente`).
 * A diferencia de `LecturaDePersonas`, recibe el `tx`: es la unica forma de
 * que la baja y el cierre confirmen o fallen juntos.
 */
export type BajaDePersonas = {
  darDeBaja(
    tx: TransaccionTenant,
    datos: { id: string; contexto: ContextoActual },
  ): Promise<{ bajaEn: Date; identidades: readonly string[] }>;
};

/**
 * La persona con su fila bloqueada, dentro del `tx` de la mudanza (S2 y S6 de
 * `persona-de-baja-coherente`): una baja o una fusion en curso la hacen
 * esperar, y la mudanza decide con lo que esas confirmaron. `terminal` es la
 * ganadora si el id era un perdedor; `null` cuando el padron no lo resuelve.
 */
export type PersonasParaEscribir = {
  bloquear(
    tx: TransaccionTenant,
    id: string,
  ): Promise<{
    terminal: string;
    dadaDeBaja: boolean;
    identidades: readonly string[];
  } | null>;
};
