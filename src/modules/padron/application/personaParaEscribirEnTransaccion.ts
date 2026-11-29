import type { TransaccionTenant } from "@/shared/tenancy/withTenant";
import type { PersonaId } from "../domain";
import type { RepositorioDePersonas } from "./puertos";

/** Lo que otro modulo necesita para decidir si escribe a nombre de la persona. */
export type PersonaParaEscribir = {
  /** El terminal: si `id` era un perdedor de fusion, la ganadora. */
  personaId: PersonaId;
  bajaEn: Date | null;
  identidades: readonly PersonaId[];
};

/**
 * La persona con su fila bloqueada, dentro del `tx` de quien llama (S6 de
 * `persona-de-baja-coherente`): una mudanza o una emision que la lee aca
 * espera a una baja o una fusion en curso y decide con lo que esa confirmo.
 * `null` cuando el id no existe o es de otro tenant.
 */
export function crearPersonaParaEscribirEnTransaccion(
  repositorio: RepositorioDePersonas,
) {
  return async function personaParaEscribirEnTransaccion(
    tx: TransaccionTenant,
    id: PersonaId,
  ): Promise<PersonaParaEscribir | null> {
    const persona = await repositorio.bloquearPorId(tx, id);
    if (!persona) return null;

    return {
      personaId: persona.id,
      bajaEn: persona.bajaEn,
      identidades: await repositorio.identidadesDe(tx, persona.id),
    };
  };
}
