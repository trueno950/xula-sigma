import type { ContextoActual } from "@/shared/auth/contexto";
import { NoEncontradoError } from "@/shared/lib/errores";
import { registrar } from "@/shared/tenancy/bitacora";
import type { TransaccionTenant } from "@/shared/tenancy/withTenant";
import { PersonaDadaDeBajaError, type PersonaId } from "../domain";
import type { RepositorioDePersonas } from "./puertos";

/** Lo que otro modulo necesita para acompanar la baja en su transaccion. */
export type BajaDePersona = {
  personaId: PersonaId;
  bajaEn: Date;
  /** Todos los ids que colapsan en la persona: sus residencias pueden estar en cualquiera. */
  identidades: readonly PersonaId[];
};

/**
 * La baja logica con el `tx` de quien llama, para que `territorio` cierre la
 * residencia en la misma transaccion (S1 de `persona-de-baja-coherente`):
 * `padron` no escribe en tablas de otros modulos. No mira el rol: lo exige el
 * caso de uso que la invoca.
 */
export function crearBajaDePersonaEnTransaccion(
  repositorio: RepositorioDePersonas,
) {
  return async function bajaDePersonaEnTransaccion(
    tx: TransaccionTenant,
    { id, contexto }: { id: PersonaId; contexto: ContextoActual },
  ): Promise<BajaDePersona> {
    // `existente.id` y no `id` crudo: `id` puede ser un perdedor de fusion.
    // Con lock: ver `bloquearPorId` en `puertos.ts`.
    const existente = await repositorio.bloquearPorId(tx, id);
    if (!existente) throw new NoEncontradoError();
    if (existente.bajaEn) throw new PersonaDadaDeBajaError();

    const bajaEn = new Date();
    await repositorio.marcarBaja(tx, existente.id, bajaEn);

    await registrar(tx, {
      ayuntamientoId: contexto.ayuntamientoId,
      actor: contexto.usuario.id,
      origen: contexto.origen,
      accion: "BAJA_PERSONA",
      entidad: "personas",
      entidadId: existente.id,
    });

    return {
      personaId: existente.id,
      bajaEn,
      identidades: await repositorio.identidadesDe(tx, existente.id),
    };
  };
}
