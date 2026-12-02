"use server";

import { controlDeCombustible } from "../../composicion";
import { comoVehiculoId } from "../../domain";
import { ejecutar, volverConError } from "./borde";
import { datosDeCarga } from "./campos";

const RUTA = "/flotilla/combustible";

export async function registrarCargaAction(formData: FormData): Promise<void> {
  const analisis = datosDeCarga.safeParse(Object.fromEntries(formData));
  if (!analisis.success)
    return volverConError(`${RUTA}/carga`, "datos-invalidos");
  const { vehiculoId, ...carga } = analisis.data;

  await ejecutar({
    ruta: RUTA,
    rutaDeError: `${RUTA}/carga`,
    ok: "carga-registrada",
    trabajo: (contexto) =>
      controlDeCombustible.registrar(
        { ...carga, vehiculoId: comoVehiculoId(vehiculoId) },
        contexto,
      ),
  });
}
