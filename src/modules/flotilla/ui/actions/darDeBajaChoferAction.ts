"use server";

import { z } from "zod";
import { gestionDeChoferes } from "../../composicion";
import { comoChoferId } from "../../domain";
import { ejecutar, volverConError } from "./borde";

const esquema = z.object({
  choferId: z.uuid(),
  confirmar: z.literal("si"),
});

const RUTA = "/flotilla/choferes";

export async function darDeBajaChoferAction(formData: FormData): Promise<void> {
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
    ok: "chofer-dado-de-baja",
    trabajo: (contexto) =>
      gestionDeChoferes.darDeBaja(
        comoChoferId(analisis.data.choferId),
        contexto,
      ),
  });
}
