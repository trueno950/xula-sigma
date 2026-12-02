"use server";

import { z } from "zod";
import { bitacoraDeViajes } from "../../composicion";
import { comoViajeId, LIMITES } from "../../domain";
import { ejecutar, volverConError } from "./borde";

const esquema = z.object({
  viajeId: z.uuid(),
  kmLlegada: z.coerce.number().int().min(LIMITES.km.min).max(LIMITES.km.max),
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

  await ejecutar({
    ruta: "/flotilla",
    ok: "regreso-registrado",
    rutaDeError: `/flotilla/viajes/${viajeId}/regreso`,
    trabajo: (contexto) =>
      bitacoraDeViajes.regreso(
        { viajeId, kmLlegada: analisis.data.kmLlegada },
        contexto,
      ),
  });
}
