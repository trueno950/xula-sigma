import { z } from "zod";
import { TIPOS_DE_DOCUMENTO } from "@/modules/constancias";

/**
 * `?q=a&q=b` llega como `string[]`, no `string` — Next no lo impide. El
 * `safeParse` cae a los defaults en vez de pasarle un arreglo a
 * `buscarTitulares`, que revienta con un 500 sobre una URL publica. Mismo
 * criterio que `/padron`.
 */
const esquemaDeParametros = z.object({
  personaId: z.string().uuid().optional(),
  q: z.string().trim().min(1).optional(),
  error: z.string().optional(),
  // S2 de `constancias-tipos`: un tipo desconocido cae a vecindad.
  tipo: z.enum(TIPOS_DE_DOCUMENTO).catch("VECINDAD"),
  dependienteId: z.string().uuid().optional().catch(undefined),
  qDependiente: z.string().trim().min(1).optional().catch(undefined),
});

export type Parametros = z.output<typeof esquemaDeParametros>;

/** Los parametros de `/constancias/emitir`; un valor roto cae a su default. */
export function leerParametros(
  crudos: Record<string, string | string[] | undefined>,
): Parametros {
  const analisis = esquemaDeParametros.safeParse(crudos);
  return analisis.success ? analisis.data : { tipo: "VECINDAD" };
}
