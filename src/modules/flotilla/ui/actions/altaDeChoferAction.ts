"use server";

import { z } from "zod";
import { fechaCivilComoDate } from "@/shared/lib/fecha";
import { gestionDeChoferes } from "../../composicion";
import { LIMITES } from "../../domain";
import { ejecutar, volverConError } from "./borde";

const esquema = z.object({
  nombre: z
    .string()
    .trim()
    .min(LIMITES.nombreDeChofer.min)
    .max(LIMITES.nombreDeChofer.max),
  // Opcional: un campo de fecha vacio llega como "".
  licenciaVence: z
    .string()
    .transform((fecha) => fecha || null)
    .refine((fecha) => fecha === null || fechaCivilComoDate(fecha) !== null),
});

const RUTA = "/flotilla/choferes";

export async function altaDeChoferAction(formData: FormData): Promise<void> {
  const analisis = esquema.safeParse(Object.fromEntries(formData));
  if (!analisis.success)
    return volverConError(`${RUTA}/alta`, "datos-invalidos");

  await ejecutar({
    ruta: RUTA,
    rutaDeError: `${RUTA}/alta`,
    ok: "chofer-registrado",
    trabajo: (contexto) => gestionDeChoferes.alta(analisis.data, contexto),
  });
}
