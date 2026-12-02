import type { ContextoActual } from "@/shared/auth/contexto";
import type { Rol } from "@/shared/auth/roles";
import { NoAutorizadoError } from "@/shared/lib/errores";
import type { AyuntamientoId } from "@/shared/tenancy/ayuntamientoId";
import { registrar } from "@/shared/tenancy/bitacora";
import {
  type TransaccionTenant,
  withTenant,
} from "@/shared/tenancy/withTenant";
import type { Capturista } from "./puertos";

type Entidad = "vehiculos" | "choferes" | "viajes" | "cargas_de_combustible";

type Escritura<T extends string> = {
  accion: string;
  entidad: Entidad;
  trabajo: (tx: TransaccionTenant) => Promise<T>;
};

/**
 * Quien escribe y desde donde. Un usuario del panel firma la bitacora con su
 * id; un chofer desde el QR la deja sin actor -no es un usuario- y su id
 * queda en la fila que capturo (`registrado_por_chofer_id`).
 */
export type Autoria = {
  ayuntamientoId: AyuntamientoId;
  registradoPor: Capturista;
  actor: string | null;
  origen: string;
};

export const autoriaDe = (contexto: ContextoActual): Autoria => ({
  ayuntamientoId: contexto.ayuntamientoId,
  registradoPor: { usuarioId: contexto.usuario.id },
  actor: contexto.usuario.id,
  origen: contexto.origen,
});

export function exigirPermiso(
  contexto: ContextoActual,
  permiso: (rol: Rol) => boolean,
): void {
  if (!permiso(contexto.usuario.rol)) throw new NoAutorizadoError();
}

/**
 * La escritura y su traza en la misma transaccion, con el id de la fila que
 * toco. Si el trabajo falla, la traza se va con el ROLLBACK. Quien llama ya
 * decidio si la autoria puede escribir.
 */
export function escribirComo<T extends string>(
  autoria: Autoria,
  { accion, entidad, trabajo }: Escritura<T>,
): Promise<T> {
  return withTenant(autoria.ayuntamientoId, async (tx) => {
    const id = await trabajo(tx);
    await registrar(tx, {
      ayuntamientoId: autoria.ayuntamientoId,
      actor: autoria.actor,
      origen: autoria.origen,
      accion,
      entidad,
      entidadId: id,
    });
    return id;
  });
}

/** La forma de toda escritura del panel: el permiso antes de abrir la transaccion. */
export async function escribir<T extends string>(
  contexto: ContextoActual,
  { permiso, ...escritura }: Escritura<T> & { permiso: (rol: Rol) => boolean },
): Promise<T> {
  exigirPermiso(contexto, permiso);
  return escribirComo(autoriaDe(contexto), escritura);
}
