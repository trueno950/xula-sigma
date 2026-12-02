import type { TransaccionTenant } from "@/shared/tenancy/withTenant";
import type { MotivoDeViaje, VehiculoId, ViajeId } from "../domain";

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
};

export type LectorDeViajes = {
  abiertos(tx: TransaccionTenant): Promise<readonly ViajeLeido[]>;
  porId(tx: TransaccionTenant, id: ViajeId): Promise<ViajeLeido | null>;
};
