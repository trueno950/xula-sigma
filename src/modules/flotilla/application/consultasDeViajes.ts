import type { ContextoActual } from "@/shared/auth/contexto";
import { withTenant } from "@/shared/tenancy/withTenant";
import type { VehiculoId, ViajeId } from "../domain";
import type {
  FichaDeVehiculo,
  FiltrosDeViajes,
  LectorDeViajes,
} from "./puertosDeLectura";

/** Lo que el historial muestra de una vez; el filtro acota el resto. */
export const LIMITE_DE_HISTORIAL = 200;
const VIAJES_EN_FICHA = 10;

/** Lecturas sin guarda de rol: ver los viajes no es registrarlos. */
export function crearConsultasDeViajes(lector: LectorDeViajes) {
  return {
    abiertos: (contexto: ContextoActual) =>
      withTenant(contexto.ayuntamientoId, (tx) => lector.abiertos(tx)),
    porId: (id: ViajeId, contexto: ContextoActual) =>
      withTenant(contexto.ayuntamientoId, (tx) => lector.porId(tx, id)),
    listar: (filtros: FiltrosDeViajes, contexto: ContextoActual) =>
      withTenant(contexto.ayuntamientoId, (tx) =>
        lector.listar(tx, { filtros, limite: LIMITE_DE_HISTORIAL }),
      ),
    ficha: (id: VehiculoId, contexto: ContextoActual) =>
      withTenant(
        contexto.ayuntamientoId,
        async (tx): Promise<FichaDeVehiculo | null> => {
          const vehiculo = await lector.vehiculo(tx, id);
          if (!vehiculo) return null;
          const [kmDelMes, ultimosViajes] = await Promise.all([
            lector.kmDelMes(tx, id),
            lector.listar(tx, {
              filtros: { vehiculoId: id },
              limite: VIAJES_EN_FICHA,
            }),
          ]);
          return { vehiculo, kmDelMes, ultimosViajes };
        },
      ),
  };
}
