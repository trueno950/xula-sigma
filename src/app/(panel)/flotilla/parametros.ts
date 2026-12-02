import { z } from "zod";
import {
  comoChoferId,
  comoVehiculoId,
  ESTADOS_DE_VIAJE,
  type DatosDeFiltrosDeViajes as FiltrosDeViajes,
} from "@/modules/flotilla";
import { fechaCivilComoDate } from "@/shared/lib/fecha";

/** Una fecha civil que existe; `2026-02-30` cae como si no viniera. */
const fecha = z
  .string()
  .refine((valor) => fechaCivilComoDate(valor) !== null)
  .optional()
  .catch(undefined);
const id = z.uuid().optional().catch(undefined);

const esquema = z.object({
  vehiculoId: id,
  choferId: id,
  estado: z.enum(ESTADOS_DE_VIAJE).optional().catch(undefined),
  desde: fecha,
  hasta: fecha,
});

/**
 * La lectura de `?vehiculoId=&choferId=&estado=&desde=&hasta=`. Un valor
 * invalido no rompe la pantalla: se lee como si no viniera, mismo criterio
 * que `constancias/parametros.ts`.
 */
export function filtrosDeViajesDe(
  parametros: Record<string, unknown>,
): FiltrosDeViajes {
  const datos = esquema.parse(parametros);
  const [desde, hasta] =
    datos.desde && datos.hasta && datos.desde > datos.hasta
      ? [datos.hasta, datos.desde]
      : [datos.desde, datos.hasta];

  return {
    ...(datos.vehiculoId
      ? { vehiculoId: comoVehiculoId(datos.vehiculoId) }
      : {}),
    ...(datos.choferId ? { choferId: comoChoferId(datos.choferId) } : {}),
    ...(datos.estado ? { estado: datos.estado } : {}),
    ...(desde ? { desde } : {}),
    ...(hasta ? { hasta } : {}),
  };
}
