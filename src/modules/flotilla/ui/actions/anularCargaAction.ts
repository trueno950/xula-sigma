"use server";

import { z } from "zod";
import { controlDeCombustible } from "../../composicion";
import { comoCargaId } from "../../domain";
import { ejecutar, volverConError } from "./borde";

const esquema = z.object({ cargaId: z.uuid(), confirmar: z.literal("si") });

/**
 * La anulacion se pide desde la ficha de la unidad. El `vehiculoId` del
 * formulario solo decide a que ficha volver: la carga se busca por su id,
 * bajo el RLS del municipio de la sesion.
 */
export async function anularCargaAction(formData: FormData): Promise<void> {
  const entrada = Object.fromEntries(formData);
  const unidad = z.uuid().safeParse(entrada.vehiculoId);
  if (!unidad.success)
    return volverConError("/flotilla/combustible", "datos-invalidos");
  const ficha = `/flotilla/vehiculos/${unidad.data}`;

  const analisis = esquema.safeParse(entrada);
  if (!analisis.success) {
    return volverConError(
      ficha,
      entrada.confirmar === "si" ? "datos-invalidos" : "anular-sin-confirmar",
    );
  }

  await ejecutar({
    ruta: ficha,
    ok: "carga-anulada",
    trabajo: (contexto) =>
      controlDeCombustible.anular(comoCargaId(analisis.data.cargaId), contexto),
  });
}
