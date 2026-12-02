"use server";

import { z } from "zod";
import { bitacoraDeViajes } from "../../composicion";
import {
  comoChoferId,
  comoVehiculoId,
  LIMITES,
  MOTIVOS_DE_VIAJE,
} from "../../domain";
import { ejecutar, volverConError } from "./borde";

const esquema = z.object({
  vehiculoId: z.uuid(),
  choferId: z.uuid(),
  motivo: z.enum(MOTIVOS_DE_VIAJE),
  destino: z.string().trim().min(LIMITES.destino.min).max(LIMITES.destino.max),
  kmSalida: z.coerce.number().int().min(LIMITES.km.min).max(LIMITES.km.max),
});

export async function registrarSalidaAction(formData: FormData): Promise<void> {
  const analisis = esquema.safeParse(Object.fromEntries(formData));
  if (!analisis.success)
    return volverConError("/flotilla/salida", "datos-invalidos");
  const { vehiculoId, choferId, ...resto } = analisis.data;

  await ejecutar({
    ruta: "/flotilla",
    ok: "salida-registrada",
    rutaDeError: "/flotilla/salida",
    trabajo: (contexto) =>
      bitacoraDeViajes.salida(
        {
          ...resto,
          vehiculoId: comoVehiculoId(vehiculoId),
          choferId: comoChoferId(choferId),
        },
        contexto,
      ),
  });
}
