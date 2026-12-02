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

/**
 * Hasta dos decimales, con punto o con coma: el ticket de la estacion trae
 * los litros asi. Un tercer decimal es un error de captura, no se redondea.
 */
export const litros = z
  .string()
  .trim()
  .transform((valor) => valor.replace(",", "."))
  .pipe(z.string().regex(/^\d{1,3}(\.\d{1,2})?$/))
  .transform(Number)
  .pipe(z.number().min(LIMITES.litros.min).max(LIMITES.litros.max));

export const datosDeCarga = z.object({
  vehiculoId: z.uuid(),
  litros,
  km,
  folio: texto(LIMITES.folioDeCarga),
});
