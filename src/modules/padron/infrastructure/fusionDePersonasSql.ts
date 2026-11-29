import { eq } from "drizzle-orm";
import type { TransaccionTenant } from "@/shared/tenancy/withTenant";
import type { PersonaId } from "../domain";
import { personas } from "./esquema";

/**
 * Implementacion de `fusionar` de `RepositorioDePersonas`, separada de
 * `repositorioDePersonasSql.ts` solo para no pasar el limite de 200 lineas
 * por archivo (`AGENTS.md`): el resto del repositorio no toca fusion, y esta
 * funcion ya carga su propio comentario largo de design.md decision 3.
 */

export async function fusionarSql(
  tx: TransaccionTenant,
  perdedoraId: PersonaId,
  ganadoraId: PersonaId,
): Promise<void> {
  await tx
    .update(personas)
    .set({ fusionadaEn: ganadoraId })
    .where(eq(personas.fusionadaEn, perdedoraId));

  await tx
    .update(personas)
    .set({ fusionadaEn: ganadoraId, fusionadaDirectoEn: ganadoraId })
    .where(eq(personas.id, perdedoraId));
}

/**
 * S4 de `persona-de-baja-coherente`: la CURP pasa de la perdedora a la
 * ganadora. Primero se vacia en la perdedora: `personas_tenant_curp_idx` no es
 * diferible y dos filas con la misma CURP chocarian en el segundo UPDATE.
 */
export async function trasladarCurpSql(
  tx: TransaccionTenant,
  { de, a, curp }: { de: PersonaId; a: PersonaId; curp: string },
): Promise<void> {
  await tx.update(personas).set({ curp: null }).where(eq(personas.id, de));
  await tx.update(personas).set({ curp }).where(eq(personas.id, a));
}
