import { z } from "zod";
import { fechaCivilComoDate } from "@/shared/lib/fecha";
import { LIMITES, TIPOS_DE_VEHICULO } from "../../domain";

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

const texto = ({ min, max }: { min: number; max: number }) =>
  z.string().trim().min(min).max(max);

/** Lo que el alta y la correccion de una unidad comparten. */
export const datosDeVehiculo = z.object({
  numeroEconomico: texto(LIMITES.numeroEconomico),
  placas: texto(LIMITES.placas).transform((placas) => placas.toUpperCase()),
  descripcion: texto(LIMITES.descripcion),
  tipo: z.enum(TIPOS_DE_VEHICULO),
});

export const datosDeChofer = z.object({
  nombre: texto(LIMITES.nombreDeChofer),
  // Opcional: un campo de fecha vacio llega como "".
  licenciaVence: z
    .string()
    .transform((fecha) => fecha || null)
    .refine((fecha) => fecha === null || fechaCivilComoDate(fecha) !== null),
});
