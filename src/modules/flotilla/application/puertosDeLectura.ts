import type { TransaccionTenant } from "@/shared/tenancy/withTenant";
import type { ChoferId, MotivoDeViaje, VehiculoId, ViajeId } from "../domain";
import type { VehiculoGuardado } from "./puertos";
import type { FotoDeCaptura } from "./puertosDeFotos";

/** Un viaje como lo lee una persona: la unidad y el chofer por su nombre. */
export type ViajeLeido = {
  id: ViajeId;
  vehiculoId: VehiculoId;
  numeroEconomico: string;
  descripcion: string;
  chofer: string;
  motivo: MotivoDeViaje;
  destino: string;
  saleEn: Date;
  kmSalida: number;
  regresaEn: Date | null;
  kmLlegada: number | null;
  /** La de salida y la de regreso, las que haya. */
  fotos: readonly FotoDeCaptura[];
  /** La salida la capturo el chofer desde el QR, no el palacio. */
  capturadoPorChofer: boolean;
};

export const ESTADOS_DE_VIAJE = ["abiertos", "cerrados"] as const;
export type EstadoDeViaje = (typeof ESTADOS_DE_VIAJE)[number];

/** Fechas civiles `AAAA-MM-DD`, comparadas contra el dia de salida en Merida. */
export type FiltrosDeViajes = {
  vehiculoId?: VehiculoId | undefined;
  choferId?: ChoferId | undefined;
  estado?: EstadoDeViaje | undefined;
  desde?: string | undefined;
  hasta?: string | undefined;
};

export type FichaDeVehiculo = {
  vehiculo: VehiculoGuardado;
  /** Km de los viajes cerrados que salieron este mes, en Merida. */
  kmDelMes: number;
  ultimosViajes: readonly ViajeLeido[];
};

export type LectorDeViajes = {
  abiertos(tx: TransaccionTenant): Promise<readonly ViajeLeido[]>;
  porId(tx: TransaccionTenant, id: ViajeId): Promise<ViajeLeido | null>;
  /** Los mas recientes primero, hasta `limite`. */
  listar(
    tx: TransaccionTenant,
    consulta: { filtros: FiltrosDeViajes; limite: number },
  ): Promise<readonly ViajeLeido[]>;
  vehiculo(
    tx: TransaccionTenant,
    id: VehiculoId,
  ): Promise<VehiculoGuardado | null>;
  kmDelMes(tx: TransaccionTenant, id: VehiculoId): Promise<number>;
};
