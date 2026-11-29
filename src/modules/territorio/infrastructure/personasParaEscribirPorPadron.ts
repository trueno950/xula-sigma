import {
  esPersonaId,
  personaParaEscribirEnTransaccion,
} from "@/modules/padron";
import type { PersonasParaEscribir } from "../application/puertosDeResidencias";

/**
 * `PersonasParaEscribir` contra el barrel de `padron`, con el `tx` de
 * `territorio`: mismo criterio que `bajaDePersonasPorPadron.ts`. Un id que no
 * es uuid no existe para el padron.
 */
export const personasParaEscribirPorPadron: PersonasParaEscribir = {
  async bloquear(tx, id) {
    if (!esPersonaId(id)) return null;
    const persona = await personaParaEscribirEnTransaccion(tx, id);
    if (!persona) return null;

    return {
      terminal: persona.personaId,
      dadaDeBaja: persona.bajaEn !== null,
      identidades: persona.identidades,
    };
  },
};
