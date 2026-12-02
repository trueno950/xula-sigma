import type { TipoDeFoto } from "@/shared/almacen";
import type { AyuntamientoId } from "@/shared/tenancy/ayuntamientoId";
import type { TransaccionTenant } from "@/shared/tenancy/withTenant";
import type { CargaId, FotoId, MomentoDeFoto, ViajeId } from "../domain";

/** De que viaje o de que carga es la foto. */
export type DestinoDeFoto = { viajeId: ViajeId } | { cargaId: CargaId };

export type FotoAInsertar = DestinoDeFoto & {
  ayuntamientoId: AyuntamientoId;
  momento: MomentoDeFoto;
  clave: string;
  tipo: TipoDeFoto;
};

export type FotoGuardada = { clave: string; tipo: TipoDeFoto };

/** Una foto ya revisada: su tipo salio de la firma de sus bytes. */
export type FotoRevisada = {
  momento: MomentoDeFoto;
  bytes: Uint8Array;
  tipo: TipoDeFoto;
  extension: "jpg" | "png";
};

export type RepositorioDeFotos = {
  insertar(tx: TransaccionTenant, foto: FotoAInsertar): Promise<void>;
  /** `null` si no es del municipio. */
  porId(tx: TransaccionTenant, id: FotoId): Promise<FotoGuardada | null>;
};

/** El tramo que la salida, el regreso y la carga comparten para sus fotos. */
export type GuardadoDeFotos = (
  tx: TransaccionTenant,
  entrada: {
    ayuntamientoId: AyuntamientoId;
    destino: DestinoDeFoto;
    fotos: readonly FotoRevisada[];
  },
) => Promise<void>;

/** Lo que un listado sabe de cada foto: para enlazarla y decir de que es. */
export type FotoDeCaptura = { id: FotoId; momento: MomentoDeFoto };
