import type { ContextoActual } from "@/shared/auth/contexto";
import { puedeFusionarPersonas } from "@/shared/auth/roles";
import { NoAutorizadoError, NoEncontradoError } from "@/shared/lib/errores";
import { registrar } from "@/shared/tenancy/bitacora";
import type { TransaccionTenant } from "@/shared/tenancy/withTenant";
import { withTenant } from "@/shared/tenancy/withTenant";
import {
  CurpsDistintasError,
  PersonaDadaDeBajaError,
  type PersonaId,
} from "../domain";
import type { PersonaGuardada, RepositorioDePersonas } from "./puertos";

/**
 * Las dos filas con lock (S6 de `persona-de-baja-coherente`), en orden de id
 * de entrada: dos fusiones cruzadas -A en B y B en A- no se traban. El lock
 * cae sobre el terminal, asi que con ids ya fusionados el orden puede
 * invertirse; Postgres corta ese deadlock abortando una de las dos, que
 * llega a la operadora como el error generico.
 */
async function bloquearLasDos(
  tx: TransaccionTenant,
  {
    repositorio,
    perdedoraId,
    ganadoraId,
  }: {
    repositorio: RepositorioDePersonas;
    perdedoraId: PersonaId;
    ganadoraId: PersonaId;
  },
): Promise<{ perdedora: PersonaGuardada; ganadora: PersonaGuardada }> {
  const filas = new Map<PersonaId, PersonaGuardada | null>();
  for (const id of [perdedoraId, ganadoraId].sort()) {
    filas.set(id, await repositorio.bloquearPorId(tx, id));
  }

  const perdedora = filas.get(perdedoraId);
  const ganadora = filas.get(ganadoraId);
  if (!perdedora || !ganadora) throw new NoEncontradoError();
  return { perdedora, ganadora };
}

/** S4 y S5 de `persona-de-baja-coherente`. */
function validarFusion(perdedora: PersonaGuardada, ganadora: PersonaGuardada) {
  if (perdedora.bajaEn || ganadora.bajaEn) {
    throw new PersonaDadaDeBajaError(
      "No se puede fusionar con una persona dada de baja del padrón.",
    );
  }
  if (perdedora.curp && ganadora.curp && perdedora.curp !== ganadora.curp) {
    throw new CurpsDistintasError();
  }
}

/**
 * Fusion no destructiva por redireccion (design.md decision 3). Los dos
 * ids que llegan pueden ya ser perdedores de una fusion anterior:
 * `bloquearPorId` los resuelve al terminal antes de operar, que es "el
 * resolutor" del algoritmo, no un metodo aparte.
 */
export function crearFusionarPersonas(repositorio: RepositorioDePersonas) {
  return async function fusionarPersonas(
    perdedoraId: PersonaId,
    ganadoraId: PersonaId,
    contexto: ContextoActual,
  ): Promise<void> {
    if (!puedeFusionarPersonas(contexto.usuario.rol)) {
      throw new NoAutorizadoError();
    }

    await withTenant(contexto.ayuntamientoId, async (tx) => {
      const { perdedora, ganadora } = await bloquearLasDos(tx, {
        repositorio,
        perdedoraId,
        ganadoraId,
      });

      // Auto-fusion: los dos terminales ya coinciden (mismo ciclo de largo
      // 1 que documenta design.md). No hay nada que fusionar ni que trazar.
      if (perdedora.id === ganadora.id) return;

      validarFusion(perdedora, ganadora);
      await repositorio.fusionar(tx, perdedora.id, ganadora.id);
      if (perdedora.curp && !ganadora.curp) {
        await repositorio.trasladarCurp(tx, {
          de: perdedora.id,
          a: ganadora.id,
          curp: perdedora.curp,
        });
      }

      await registrar(tx, {
        ayuntamientoId: contexto.ayuntamientoId,
        actor: contexto.usuario.id,
        origen: contexto.origen,
        accion: "FUSIONAR_PERSONA",
        entidad: "personas",
        entidadId: perdedora.id,
      });
    });
  };
}
