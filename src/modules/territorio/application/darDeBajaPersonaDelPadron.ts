import type { ContextoActual } from "@/shared/auth/contexto";
import { puedeEscribir } from "@/shared/auth/roles";
import { NoAutorizadoError } from "@/shared/lib/errores";
import { fechaCivilEnMerida } from "@/shared/lib/fecha";
import { registrar } from "@/shared/tenancy/bitacora";
import { withTenant } from "@/shared/tenancy/withTenant";
import type {
  BajaDePersonas,
  RepositorioDeResidencias,
} from "./puertosDeResidencias";

/**
 * «Dar de baja» de la ficha del padron (S1 de `persona-de-baja-coherente`):
 * la baja de la persona y el cierre de su residencia abierta, en una sola
 * transaccion y con la misma fecha. Vive en `territorio` porque `territorio`
 * ya depende de `padron` y no al reves: `padron` no escribe `residencias`.
 *
 * La residencia se cierra en todas las identidades de la persona -mismo
 * criterio que `registrarMudanza`-: una perdedora de fusion puede conservar
 * la suya abierta.
 */
export function crearDarDeBajaPersonaDelPadron({
  residencias,
  padron,
}: {
  residencias: Pick<RepositorioDeResidencias, "cerrarAbiertas">;
  padron: BajaDePersonas;
}) {
  return async function darDeBajaPersonaDelPadron(
    personaId: string,
    contexto: ContextoActual,
  ): Promise<void> {
    if (!puedeEscribir(contexto.usuario.rol)) throw new NoAutorizadoError();

    await withTenant(contexto.ayuntamientoId, async (tx) => {
      const { bajaEn, identidades } = await padron.darDeBaja(tx, {
        id: personaId,
        contexto,
      });

      const cerradas = await residencias.cerrarAbiertas(
        tx,
        identidades,
        fechaCivilEnMerida(bajaEn),
      );
      for (const entidadId of cerradas) {
        await registrar(tx, {
          ayuntamientoId: contexto.ayuntamientoId,
          actor: contexto.usuario.id,
          origen: contexto.origen,
          accion: "CERRAR_RESIDENCIA",
          entidad: "residencias",
          entidadId,
        });
      }
    });
  };
}
