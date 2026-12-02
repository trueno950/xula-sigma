"use server";

import { z } from "zod";
import { gestionDeChoferes } from "../../composicion";
import { comoChoferId } from "../../domain";
import { ejecutar, volverConError } from "./borde";

const RUTA = "/flotilla/choferes";

/** El PIN llega como texto; su regla la aplica el dominio (`validarPin`). */
const campos = z.object({ choferId: z.uuid(), pin: z.string().max(20) });

export async function asignarPinAction(formData: FormData): Promise<void> {
  const analisis = campos.safeParse(Object.fromEntries(formData));
  if (!analisis.success) return volverConError(RUTA, "datos-invalidos");
  const { choferId, pin } = analisis.data;

  await ejecutar({
    ruta: RUTA,
    rutaDeError: `${RUTA}/${choferId}/corregir`,
    rutaSiNoExiste: RUTA,
    ok: "pin-asignado",
    trabajo: (contexto) =>
      gestionDeChoferes.asignarPin(comoChoferId(choferId), pin, contexto),
  });
}
