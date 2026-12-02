import { randomUUID } from "node:crypto";
import {
  type AlmacenDeArchivos,
  claveDeArchivo,
  revisarFoto,
} from "@/shared/almacen";
import type { ContextoActual } from "@/shared/auth/contexto";
import { withTenant } from "@/shared/tenancy/withTenant";
import {
  type FotoId,
  FotoInvalidaError,
  FotoNoGuardadaError,
  type MomentoDeFoto,
} from "../domain";
import type {
  FotoRevisada,
  GuardadoDeFotos,
  RepositorioDeFotos,
} from "./puertosDeFotos";

/**
 * Las fotos de una captura, revisadas antes de abrir la transaccion: una
 * que no es imagen rechaza la captura entera, sin tocar la base ni el
 * almacen. El momento sin foto se descarta.
 */
export function revisarFotos(
  fotos: Partial<Record<MomentoDeFoto, Uint8Array | undefined>>,
): FotoRevisada[] {
  return Object.entries(fotos).flatMap(([momento, bytes]) => {
    if (!bytes) return [];
    const revision = revisarFoto(bytes);
    if (!revision.ok) throw new FotoInvalidaError(revision.motivo);
    const { tipo, extension } = revision;
    return [{ momento: momento as MomentoDeFoto, bytes, tipo, extension }];
  });
}

/**
 * La subida ocurre adentro de la transaccion de la captura y despues de sus
 * reglas: si el km no se acepta, no se sube nada; si el almacen falla, la
 * captura se revierte. Si la base falla despues de subir, queda un objeto
 * sin fila; su clave lleva un uuid y nadie la conoce.
 */
export function crearFotosDeFlotilla({
  almacen,
  repositorio,
  nuevoId = randomUUID,
}: {
  almacen: AlmacenDeArchivos;
  repositorio: RepositorioDeFotos;
  nuevoId?: () => string;
}) {
  const guardar: GuardadoDeFotos = async (
    tx,
    { ayuntamientoId, destino, fotos },
  ) => {
    for (const { momento, bytes, tipo, extension } of fotos) {
      const clave = claveDeArchivo({
        ayuntamientoId,
        carpeta: "flotilla",
        id: nuevoId(),
        extension,
      });
      try {
        await almacen.guardar(clave, bytes, tipo);
      } catch (error) {
        throw new FotoNoGuardadaError({ cause: error });
      }
      await repositorio.insertar(tx, {
        ...destino,
        ayuntamientoId,
        momento,
        clave,
        tipo,
      });
    }
  };

  return {
    guardar,

    /** Cualquier rol con sesion ve las fotos: flotilla es visible para todos. */
    leer: async (id: FotoId, contexto: ContextoActual) => {
      const foto = await withTenant(contexto.ayuntamientoId, (tx) =>
        repositorio.porId(tx, id),
      );
      if (!foto) return null;
      const bytes = await almacen.leer(contexto.ayuntamientoId, foto.clave);
      return { bytes, tipo: foto.tipo };
    },
  };
}
