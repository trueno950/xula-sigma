import type { AyuntamientoId } from "@/shared/tenancy/ayuntamientoId";
import type { TransaccionTenant } from "@/shared/tenancy/withTenant";
import type { ChoferId, TipoDeVehiculo, VehiculoId } from "../domain";

export type DatosDeVehiculo = {
  numeroEconomico: string;
  placas: string;
  descripcion: string;
  tipo: TipoDeVehiculo;
  odometroInicial: number;
};

export type VehiculoGuardado = DatosDeVehiculo & {
  id: VehiculoId;
  bajaEn: Date | null;
  /** El odometro inicial o la llegada mas alta de sus viajes. */
  ultimoKm: number;
  /** Si tiene un viaje sin regreso: no se puede dar de baja ni volver a salir. */
  enViaje: boolean;
};

export type DatosDeChofer = {
  nombre: string;
  /** Fecha civil `YYYY-MM-DD`, o `null` si no se capturo. */
  licenciaVence: string | null;
};

export type ChoferGuardado = DatosDeChofer & {
  id: ChoferId;
  bajaEn: Date | null;
};

/** Lo que pasa al pedir la baja de un vehiculo activo. */
export type ResultadoDeBaja = "dado-de-baja" | "no-encontrado" | "en-viaje";

export type RepositorioDeVehiculos = {
  /** Lanza `NumeroEconomicoDuplicadoError` si choca con otro activo. */
  crear(
    tx: TransaccionTenant,
    datos: DatosDeVehiculo & { ayuntamientoId: AyuntamientoId },
  ): Promise<VehiculoId>;
  darDeBaja(tx: TransaccionTenant, id: VehiculoId): Promise<ResultadoDeBaja>;
  listar(tx: TransaccionTenant): Promise<readonly VehiculoGuardado[]>;
};

export type RepositorioDeChoferes = {
  crear(
    tx: TransaccionTenant,
    datos: DatosDeChofer & { ayuntamientoId: AyuntamientoId },
  ): Promise<ChoferId>;
  /** `false` si no existe en el municipio o ya estaba de baja. */
  darDeBaja(tx: TransaccionTenant, id: ChoferId): Promise<boolean>;
  listar(tx: TransaccionTenant): Promise<readonly ChoferGuardado[]>;
};
