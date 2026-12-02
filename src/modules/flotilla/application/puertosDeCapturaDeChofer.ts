import type { AyuntamientoId } from "@/shared/tenancy/ayuntamientoId";
import type { TransaccionTenant } from "@/shared/tenancy/withTenant";
import type { ChoferId, VehiculoId, ViajeId } from "../domain";

/** Lo que la pantalla del chofer sabe de la unidad activa. */
export type UnidadDelChofer = {
  id: VehiculoId;
  numeroEconomico: string;
  descripcion: string;
  ultimoKm: number;
  viajeAbierto: { id: ViajeId; kmSalida: number } | null;
};

export type LectorDeCapturaDeChofer = {
  /** `null` si no existe en el municipio o esta de baja. */
  unidad(
    tx: TransaccionTenant,
    id: VehiculoId,
  ): Promise<UnidadDelChofer | null>;
  /** Los activos que ya tienen PIN: los unicos que pueden capturar. */
  choferesConPin(
    tx: TransaccionTenant,
  ): Promise<readonly { id: ChoferId; nombre: string }[]>;
};

/**
 * Verifica el PIN contando solo los fallos. `false` si no coincide, si el
 * chofer no es del municipio, esta de baja o no tiene PIN; lanza
 * `RitmoExcedidoError` con la ventana llena.
 */
export type VerificacionDePin = (
  ayuntamientoId: AyuntamientoId,
  intento: { choferId: ChoferId; pin: string; ip: string },
) => Promise<boolean>;

/** Quien dice ser el chofer y desde donde, tal como llega del formulario. */
export type IdentidadDeChofer = {
  ayuntamientoId: AyuntamientoId;
  vehiculoId: VehiculoId;
  choferId: ChoferId;
  pin: string;
  ip: string;
  origen: string;
};
