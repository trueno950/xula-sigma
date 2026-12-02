"use server";

import { z } from "zod";
import { gestionDeChoferes } from "../../composicion";
import { comoChoferId } from "../../domain";
import { ejecutar, volverConError } from "./borde";
import { datosDeChofer } from "./campos";

const RUTA = "/flotilla/choferes";

export async function corregirChoferAction(formData: FormData): Promise<void> {
  const entrada = Object.fromEntries(formData);
  const id = z.uuid().safeParse(entrada.choferId);
  if (!id.success) return volverConError(RUTA, "datos-invalidos");
  const formulario = `${RUTA}/${id.data}/corregir`;

  const analisis = datosDeChofer.safeParse(entrada);
  if (!analisis.success) return volverConError(formulario, "datos-invalidos");

  await ejecutar({
    ruta: RUTA,
    rutaDeError: formulario,
    rutaSiNoExiste: RUTA,
    ok: "chofer-corregido",
    trabajo: (contexto) =>
      gestionDeChoferes.corregir(
        comoChoferId(id.data),
        analisis.data,
        contexto,
      ),
  });
}
