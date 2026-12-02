"use server";

import { gestionDeChoferes } from "../../composicion";
import { ejecutar, volverConError } from "./borde";
import { datosDeChofer } from "./campos";

const RUTA = "/flotilla/choferes";

export async function altaDeChoferAction(formData: FormData): Promise<void> {
  const analisis = datosDeChofer.safeParse(Object.fromEntries(formData));
  if (!analisis.success)
    return volverConError(`${RUTA}/alta`, "datos-invalidos");

  await ejecutar({
    ruta: RUTA,
    rutaDeError: `${RUTA}/alta`,
    ok: "chofer-registrado",
    trabajo: (contexto) => gestionDeChoferes.alta(analisis.data, contexto),
  });
}
