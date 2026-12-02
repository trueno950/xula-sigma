import { z } from "zod";

const esquema = z.object({
  error: z.string().max(40).optional().catch(undefined),
  ok: z.string().max(40).optional().catch(undefined),
});

/**
 * `?error=` y `?ok=` como texto acotado: la pantalla solo pinta los codigos
 * del catalogo de `flotilla`, asi que aca basta con que sean texto.
 */
export const avisosDe = (parametros: Record<string, unknown>) =>
  esquema.parse(parametros);
