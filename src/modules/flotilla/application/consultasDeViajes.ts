import type { ContextoActual } from "@/shared/auth/contexto";
import { withTenant } from "@/shared/tenancy/withTenant";
import type { ViajeId } from "../domain";
import type { LectorDeViajes } from "./puertosDeLectura";

/** Lecturas sin guarda de rol: ver los viajes no es registrarlos. */
export function crearConsultasDeViajes(lector: LectorDeViajes) {
  return {
    abiertos: (contexto: ContextoActual) =>
      withTenant(contexto.ayuntamientoId, (tx) => lector.abiertos(tx)),
    porId: (id: ViajeId, contexto: ContextoActual) =>
      withTenant(contexto.ayuntamientoId, (tx) => lector.porId(tx, id)),
  };
}
