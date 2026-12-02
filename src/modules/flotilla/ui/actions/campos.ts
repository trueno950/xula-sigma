import { z } from "zod";
import { LIMITES } from "../../domain";

/**
 * Un kilometraje escrito en el formulario. Convertir sin mas haria de
 * `""` un 0 -`Number("")` es 0- y un campo en blanco pasaria como odometro
 * en cero: se exige texto antes de convertir. Un texto que no es numero da
 * `NaN`, que `z.number()` rechaza.
 */
export const km = z
  .string()
  .trim()
  .min(1)
  .transform(Number)
  .pipe(z.number().int().min(LIMITES.km.min).max(LIMITES.km.max));
