"use server";

import { z } from "zod";
import { bitacoraDeViajes } from "../../composicion";
import { comoViajeId } from "../../domain";
import { ejecutar, volverConError } from "./borde";
import { km } from "./campos";
import { fotoDe } from "./fotos";

const esquema = z.object({
  viajeId: z.uuid(),
  kmLlegada: km,
});

export async function registrarRegresoAction(
  formData: FormData,
): Promise<void> {
  const entrada = Object.fromEntries(formData);
  const analisis = esquema.safeParse(entrada);
  if (!analisis.success) {
    // Sin un id valido no hay regreso al que volver.
    const viajeId = z.uuid().safeParse(entrada.viajeId);
    return volverConError(
      viajeId.success
        ? `/flotilla/viajes/${viajeId.data}/regreso`
        : "/flotilla",
      "datos-invalidos",
    );
  }
  const viajeId = comoViajeId(analisis.data.viajeId);
  const fotoDelOdometro = await fotoDe(formData, "fotoDelOdometro");

  await ejecutar({
    ruta: "/flotilla",
    ok: "regreso-registrado",
    rutaDeError: `/flotilla/viajes/${viajeId}/regreso`,
    trabajo: (contexto) =>
      bitacoraDeViajes.regreso(
        { viajeId, kmLlegada: analisis.data.kmLlegada, fotoDelOdometro },
        contexto,
      ),
  });
}
