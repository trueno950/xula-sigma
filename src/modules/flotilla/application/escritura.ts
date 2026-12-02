import type { ContextoActual } from "@/shared/auth/contexto";
import type { Rol } from "@/shared/auth/roles";
import { NoAutorizadoError } from "@/shared/lib/errores";
import { registrar } from "@/shared/tenancy/bitacora";
import {
  type TransaccionTenant,
  withTenant,
} from "@/shared/tenancy/withTenant";

type Escritura<T extends string> = {
  permiso: (rol: Rol) => boolean;
  accion: string;
  entidad: "vehiculos" | "choferes" | "viajes" | "cargas_de_combustible";
  trabajo: (tx: TransaccionTenant) => Promise<T>;
};

/**
 * La forma de toda escritura de `flotilla`: el permiso antes de abrir la
 * transaccion, y la traza adentro de la misma, con el id de la fila que
 * toco. Si el trabajo falla, la traza se va con el ROLLBACK.
 */
export async function escribir<T extends string>(
  contexto: ContextoActual,
  { permiso, accion, entidad, trabajo }: Escritura<T>,
): Promise<T> {
  if (!permiso(contexto.usuario.rol)) throw new NoAutorizadoError();

  return withTenant(contexto.ayuntamientoId, async (tx) => {
    const id = await trabajo(tx);
    await registrar(tx, {
      ayuntamientoId: contexto.ayuntamientoId,
      actor: contexto.usuario.id,
      origen: contexto.origen,
      accion,
      entidad,
      entidadId: id,
    });
    return id;
  });
}
