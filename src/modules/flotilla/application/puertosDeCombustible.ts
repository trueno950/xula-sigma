import type { AyuntamientoId } from "@/shared/tenancy/ayuntamientoId";
import type { TransaccionTenant } from "@/shared/tenancy/withTenant";
import type { CargaId, RendimientoDeCarga, VehiculoId } from "../domain";
import type { Capturista } from "./puertos";
import type { FotoDeCaptura } from "./puertosDeFotos";

export type DatosDeCarga = {
  vehiculoId: VehiculoId;
  litros: number;
  km: number;
  /** El folio del vale o del ticket de la estacion. */
  folio: string;
};

/** Lo que la carga necesita saber de la unidad, leido con la fila bloqueada. */
export type UnidadParaCarga = { deBaja: boolean; ultimoKm: number };

export type RepositorioDeCargas = {
  /** Bloquea la fila del vehiculo: ordena la carga contra un viaje o una baja. */
  unidadParaCarga(
    tx: TransaccionTenant,
    id: VehiculoId,
  ): Promise<UnidadParaCarga | null>;
  crear(
    tx: TransaccionTenant,
    datos: DatosDeCarga & {
      ayuntamientoId: AyuntamientoId;
      registradoPor: Capturista;
    },
  ): Promise<CargaId>;
  /**
   * Marca la carga como anulada. `false` si no es del municipio o ya estaba
   * anulada. Lanza `FolioDeCargaDuplicadoError` desde `crear` si el folio ya
   * esta en otra carga vigente de la misma unidad.
   */
  anular(
    tx: TransaccionTenant,
    id: CargaId,
    anuladaPorUsuarioId: string,
  ): Promise<boolean>;
};

export type CargaGuardada = DatosDeCarga & {
  id: CargaId;
  numeroEconomico: string;
  cargadaEn: Date;
  /** Fecha civil `YYYY-MM-DD` de la carga en Merida. */
  diaDeCarga: string;
  /** La del odometro y la del ticket, las que haya. */
  fotos: readonly FotoDeCaptura[];
  /** La capturo el chofer desde el QR, no el palacio. */
  capturadoPorChofer: boolean;
};

export type CargaListada = CargaGuardada & RendimientoDeCarga;

export type FiltrosDeCargas = {
  vehiculoId?: VehiculoId | undefined;
  /** Fechas civiles `YYYY-MM-DD`, inclusivas. */
  desde?: string | undefined;
  hasta?: string | undefined;
};

export type LectorDeCargas = {
  /**
   * Solo las vigentes, en el orden del odometro: el rendimiento se calcula
   * en ese orden.
   */
  listar(
    tx: TransaccionTenant,
    filtros: { vehiculoId?: VehiculoId | undefined },
  ): Promise<readonly CargaGuardada[]>;
};
