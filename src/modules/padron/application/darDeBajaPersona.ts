import type { ContextoActual } from "@/shared/auth/contexto";
import { puedeEscribir } from "@/shared/auth/roles";
import { NoAutorizadoError } from "@/shared/lib/errores";
import { withTenant } from "@/shared/tenancy/withTenant";
import type { PersonaId } from "../domain";
import { crearBajaDePersonaEnTransaccion } from "./bajaDePersonaEnTransaccion";
import type { RepositorioDePersonas } from "./puertos";

/**
 * Baja logica, sin motivo estructurado (proposal.md, ronda de preguntas
 * #5): un motivo abierto sobre por que se dio de baja a una persona es
 * dato sensible sin proteccion, y la categoria cerrada no se inventa sin
 * el municipio piloto. La firma no acepta ese campo a proposito.
 *
 * Solo la ficha del padron: la pantalla da de baja por
 * `darDeBajaPersonaDelPadron` de `territorio`, que ademas cierra la
 * residencia en la misma transaccion (S1 de `persona-de-baja-coherente`).
 */
export function crearDarDeBajaPersona(repositorio: RepositorioDePersonas) {
  const bajaEnTransaccion = crearBajaDePersonaEnTransaccion(repositorio);

  return async function darDeBajaPersona(
    id: PersonaId,
    contexto: ContextoActual,
  ): Promise<void> {
    if (!puedeEscribir(contexto.usuario.rol)) throw new NoAutorizadoError();

    await withTenant(contexto.ayuntamientoId, (tx) =>
      bajaEnTransaccion(tx, { id, contexto }),
    );
  };
}
