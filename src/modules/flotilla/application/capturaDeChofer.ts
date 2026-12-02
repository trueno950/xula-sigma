import { NoEncontradoError } from "@/shared/lib/errores";
import type { AyuntamientoId } from "@/shared/tenancy/ayuntamientoId";
import { withTenant } from "@/shared/tenancy/withTenant";
import {
  FotoFaltanteError,
  type MomentoDeFoto,
  type MotivoDeViaje,
  nombresCortos,
  PinIncorrectoError,
  SinViajeAbiertoError,
  type VehiculoId,
} from "../domain";
import type { crearBitacoraDeViajes } from "./bitacoraDeViajes";
import type { crearControlDeCombustible } from "./controlDeCombustible";
import type { Autoria } from "./escritura";
import type {
  IdentidadDeChofer,
  LectorDeCapturaDeChofer,
  VerificacionDePin,
} from "./puertosDeCapturaDeChofer";

type Foto = Uint8Array | undefined;
type Viajes = Pick<
  ReturnType<typeof crearBitacoraDeViajes>,
  "salidaComo" | "regresoComo"
>;
type Combustible = Pick<
  ReturnType<typeof crearControlDeCombustible>,
  "registrarComo"
>;

/**
 * La captura del chofer desde el QR de la unidad (S5 de `captura-de-chofer`):
 * sin sesion, con su PIN en cada captura y las fotos obligatorias. Las
 * reglas de km, viaje abierto y folio son las del palacio: este caso de uso
 * solo decide quien firma.
 */
export function crearCapturaDeChofer({
  lector,
  verificarPin,
  viajes,
  combustible,
}: {
  lector: LectorDeCapturaDeChofer;
  verificarPin: VerificacionDePin;
  viajes: Viajes;
  combustible: Combustible;
}) {
  /** Las fotos antes que el PIN: una captura incompleta no gasta intentos. */
  async function autenticar(
    { ayuntamientoId, choferId, pin, ip, origen }: IdentidadDeChofer,
    fotos: Partial<Record<MomentoDeFoto, Foto>>,
  ): Promise<Autoria> {
    for (const [momento, foto] of Object.entries(fotos)) {
      if (!foto) throw new FotoFaltanteError(momento as MomentoDeFoto);
    }
    if (!(await verificarPin(ayuntamientoId, { choferId, pin, ip }))) {
      throw new PinIncorrectoError();
    }
    return {
      ayuntamientoId,
      registradoPor: { choferId },
      actor: null,
      origen,
    };
  }

  const unidadDe = (ayuntamientoId: AyuntamientoId, id: VehiculoId) =>
    withTenant(ayuntamientoId, (tx) => lector.unidad(tx, id));

  return {
    pantalla: async (ayuntamientoId: AyuntamientoId, id: VehiculoId) => {
      const unidad = await unidadDe(ayuntamientoId, id);
      if (!unidad) return null;
      const choferes = await withTenant(ayuntamientoId, (tx) =>
        lector.choferesConPin(tx),
      );
      return { unidad, choferes: nombresCortos(choferes) };
    },

    salida: async (
      identidad: IdentidadDeChofer,
      datos: {
        motivo: MotivoDeViaje;
        destino: string;
        kmSalida: number;
        fotoDelOdometro: Foto;
      },
    ) => {
      const autoria = await autenticar(identidad, {
        SALIDA: datos.fotoDelOdometro,
      });
      return viajes.salidaComo(
        autoria,
        {
          vehiculoId: identidad.vehiculoId,
          choferId: identidad.choferId,
          ...datos,
        },
        "SALIDA_DE_VIAJE_POR_CHOFER",
      );
    },

    regreso: async (
      identidad: IdentidadDeChofer,
      datos: { kmLlegada: number; fotoDelOdometro: Foto },
    ) => {
      const autoria = await autenticar(identidad, {
        REGRESO: datos.fotoDelOdometro,
      });
      const unidad = await unidadDe(
        identidad.ayuntamientoId,
        identidad.vehiculoId,
      );
      if (!unidad) throw new NoEncontradoError();
      if (!unidad.viajeAbierto) throw new SinViajeAbiertoError();
      return viajes.regresoComo(
        autoria,
        { viajeId: unidad.viajeAbierto.id, ...datos },
        "REGRESO_DE_VIAJE_POR_CHOFER",
      );
    },

    carga: async (
      identidad: IdentidadDeChofer,
      datos: {
        litros: number;
        km: number;
        folio: string;
        fotoDelOdometro: Foto;
        fotoDelTicket: Foto;
      },
    ) => {
      const autoria = await autenticar(identidad, {
        ODOMETRO_DE_CARGA: datos.fotoDelOdometro,
        TICKET_DE_CARGA: datos.fotoDelTicket,
      });
      return combustible.registrarComo(
        autoria,
        { vehiculoId: identidad.vehiculoId, ...datos },
        "CARGA_DE_COMBUSTIBLE_POR_CHOFER",
      );
    },
  };
}
