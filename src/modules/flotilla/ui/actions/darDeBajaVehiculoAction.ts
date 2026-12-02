"use server";

import { z } from "zod";
import { gestionDeVehiculos } from "../../composicion";
import { comoVehiculoId } from "../../domain";
import { ejecutar, volverConError } from "./borde";

const esquema = z.object({
  vehiculoId: z.uuid(),
  confirmar: z.literal("si"),
});

const RUTA = "/flotilla/vehiculos";

export async function darDeBajaVehiculoAction(
  formData: FormData,
): Promise<void> {
  const entrada = Object.fromEntries(formData);
  const analisis = esquema.safeParse(entrada);
  if (!analisis.success) {
    return volverConError(
      RUTA,
      entrada.confirmar === "si" ? "datos-invalidos" : "sin-confirmar",
    );
  }

  await ejecutar({
    ruta: RUTA,
    ok: "vehiculo-dado-de-baja",
    trabajo: (contexto) =>
      gestionDeVehiculos.darDeBaja(
        comoVehiculoId(analisis.data.vehiculoId),
        contexto,
      ),
  });
}
