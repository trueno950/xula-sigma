import { bajaDePersonaEnTransaccion, comoPersonaId } from "@/modules/padron";
import type { BajaDePersonas } from "../application/puertosDeResidencias";

/**
 * `BajaDePersonas` contra el barrel de `padron`, mismo criterio que
 * `lectorDePersonasPorPadron.ts`: `comoPersonaId` convierte en esta frontera.
 * Pasa el `tx` de `territorio` -no abre el suyo-, asi que la baja y el cierre
 * de la residencia son una sola transaccion.
 */
export const bajaDePersonasPorPadron: BajaDePersonas = {
  darDeBaja: (tx, { id, contexto }) =>
    bajaDePersonaEnTransaccion(tx, { id: comoPersonaId(id), contexto }),
};
