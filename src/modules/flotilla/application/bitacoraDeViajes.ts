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
import {
  type Autoria,
  autoriaDe,
  escribirComo,
  exigirPermiso,
} from "./escritura";
import { revisarFotos } from "./fotos";
import type { DatosDeSalida, RepositorioDeViajes } from "./puertos";
import type { GuardadoDeFotos } from "./puertosDeFotos";

/** La foto del odometro es opcional en la captura del palacio. */
type ConFoto = { fotoDelOdometro?: Uint8Array | undefined };

/**
 * Salida y regreso de un viaje. Los captura el mostrador (`puedeEscribir`):
 * quien entrega las llaves anota la salida y quien las recibe, el regreso.
 * La hora la pone la base al guardar, nunca el formulario.
 */
export function crearBitacoraDeViajes(
  repositorio: RepositorioDeViajes,
  guardarFotos: GuardadoDeFotos,
) {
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

  /** La salida con sus reglas, para quien ya sabe que la autoria puede escribir. */
  async function salidaComo(
    autoria: Autoria,
    { fotoDelOdometro, ...datos }: DatosDeSalida & ConFoto,
    accion = "SALIDA_DE_VIAJE",
  ) {
    const fotos = revisarFotos({ SALIDA: fotoDelOdometro });
    return escribirComo(autoria, {
      accion,
      entidad: "viajes",
      trabajo: async (tx) => {
        const { ultimoKm } = await exigirUnidad(tx, datos);
        validarSalida({ ultimoKm, kmSalida: datos.kmSalida });
        const viajeId = await repositorio.crear(tx, {
          ...datos,
          ayuntamientoId: autoria.ayuntamientoId,
          registradoPor: autoria.registradoPor,
        });
        await guardarFotos(tx, {
          ayuntamientoId: autoria.ayuntamientoId,
          destino: { viajeId },
          fotos,
        });
        return viajeId;
      },
    });
  }

  async function regresoComo(
    autoria: Autoria,
    {
      viajeId,
      kmLlegada,
      fotoDelOdometro,
    }: { viajeId: ViajeId; kmLlegada: number } & ConFoto,
    accion = "REGRESO_DE_VIAJE",
  ) {
    const fotos = revisarFotos({ REGRESO: fotoDelOdometro });
    return escribirComo(autoria, {
      accion,
      entidad: "viajes",
      trabajo: async (tx) => {
        const viaje = await repositorio.paraRegreso(tx, viajeId);
        if (!viaje) throw new NoEncontradoError();
        if (viaje.cerrado) throw new ViajeCerradoError();
        validarRegreso({ kmSalida: viaje.kmSalida, kmLlegada });
        await repositorio.cerrar(tx, viajeId, {
          kmLlegada,
          registradoPor: autoria.registradoPor,
        });
        await guardarFotos(tx, {
          ayuntamientoId: autoria.ayuntamientoId,
          destino: { viajeId },
          fotos,
        });
        return viajeId;
      },
    });
  }

  return {
    salida: async (
      datos: DatosDeSalida & ConFoto,
      contexto: ContextoActual,
    ) => {
      exigirPermiso(contexto, puedeEscribir);
      return salidaComo(autoriaDe(contexto), datos);
    },

    regreso: async (
      datos: { viajeId: ViajeId; kmLlegada: number } & ConFoto,
      contexto: ContextoActual,
    ) => {
      exigirPermiso(contexto, puedeEscribir);
      return regresoComo(autoriaDe(contexto), datos);
    },

    salidaComo,
    regresoComo,
  };
}
