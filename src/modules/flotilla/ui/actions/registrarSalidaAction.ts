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
import { km } from "./campos";
import { fotoDe } from "./fotos";

const esquema = z.object({
  vehiculoId: z.uuid(),
  choferId: z.uuid(),
  motivo: z.enum(MOTIVOS_DE_VIAJE),
  destino: z.string().trim().min(LIMITES.destino.min).max(LIMITES.destino.max),
  kmSalida: km,
});

export async function registrarSalidaAction(formData: FormData): Promise<void> {
  const analisis = esquema.safeParse(Object.fromEntries(formData));
  if (!analisis.success)
    return volverConError("/flotilla/salida", "datos-invalidos");
  const { vehiculoId, choferId, ...resto } = analisis.data;
  const fotoDelOdometro = await fotoDe(formData, "fotoDelOdometro");

  await ejecutar({
    ruta: "/flotilla",
    ok: "salida-registrada",
    rutaDeError: "/flotilla/salida",
    trabajo: (contexto) =>
      bitacoraDeViajes.salida(
        {
          ...resto,
          fotoDelOdometro,
          vehiculoId: comoVehiculoId(vehiculoId),
          choferId: comoChoferId(choferId),
        },
        contexto,
      ),
  });
}
