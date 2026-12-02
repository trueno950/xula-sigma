import type { ContextoActual } from "@/shared/auth/contexto";
import { puedeEscribir } from "@/shared/auth/roles";
import { NoEncontradoError } from "@/shared/lib/errores";
import type { TransaccionTenant } from "@/shared/tenancy/withTenant";
import {
  ChoferDeBajaError,
  type ChoferId,
  VehiculoDeBajaError,
  type VehiculoId,
  ViajeAbiertoError,
  ViajeCerradoError,
  type ViajeId,
  validarRegreso,
  validarSalida,
} from "../domain";
import { escribir } from "./escritura";
import type { DatosDeSalida, RepositorioDeViajes } from "./puertos";

/**
 * Salida y regreso de un viaje. Los captura el mostrador (`puedeEscribir`):
 * quien entrega las llaves anota la salida y quien las recibe, el regreso.
 * La hora la pone la base al guardar, nunca el formulario.
 */
export function crearBitacoraDeViajes(repositorio: RepositorioDeViajes) {
  async function exigirUnidad(
    tx: TransaccionTenant,
    { vehiculoId, choferId }: { vehiculoId: VehiculoId; choferId: ChoferId },
  ) {
    const unidad = await repositorio.unidadParaSalida(tx, vehiculoId);
    if (!unidad) throw new NoEncontradoError();
    if (unidad.deBaja) throw new VehiculoDeBajaError();
    if (unidad.enViaje) throw new ViajeAbiertoError();

    const choferActivo = await repositorio.choferEstaActivo(tx, choferId);
    if (choferActivo === null) throw new NoEncontradoError();
    if (!choferActivo) throw new ChoferDeBajaError();
    return unidad;
  }

  return {
    salida: (datos: DatosDeSalida, contexto: ContextoActual) =>
      escribir(contexto, {
        permiso: puedeEscribir,
        accion: "SALIDA_DE_VIAJE",
        entidad: "viajes",
        trabajo: async (tx) => {
          const { ultimoKm } = await exigirUnidad(tx, datos);
          validarSalida({ ultimoKm, kmSalida: datos.kmSalida });
          return repositorio.crear(tx, {
            ...datos,
            ayuntamientoId: contexto.ayuntamientoId,
            registradoPorUsuarioId: contexto.usuario.id,
          });
        },
      }),

    regreso: (
      { viajeId, kmLlegada }: { viajeId: ViajeId; kmLlegada: number },
      contexto: ContextoActual,
    ) =>
      escribir(contexto, {
        permiso: puedeEscribir,
        accion: "REGRESO_DE_VIAJE",
        entidad: "viajes",
        trabajo: async (tx) => {
          const viaje = await repositorio.paraRegreso(tx, viajeId);
          if (!viaje) throw new NoEncontradoError();
          if (viaje.cerrado) throw new ViajeCerradoError();
          validarRegreso({ kmSalida: viaje.kmSalida, kmLlegada });
          await repositorio.cerrar(tx, viajeId, kmLlegada);
          return viajeId;
        },
      }),
  };
}
