"use server";

import { controlDeCombustible } from "../../composicion";
import { comoVehiculoId } from "../../domain";
import { ejecutar, volverConError } from "./borde";
import { datosDeCarga } from "./campos";
import { fotoDe } from "./fotos";

const RUTA = "/flotilla/combustible";

export async function registrarCargaAction(formData: FormData): Promise<void> {
  const analisis = datosDeCarga.safeParse(Object.fromEntries(formData));
  if (!analisis.success)
    return volverConError(`${RUTA}/carga`, "datos-invalidos");
  const { vehiculoId, ...carga } = analisis.data;
  const [fotoDelOdometro, fotoDelTicket] = await Promise.all([
    fotoDe(formData, "fotoDelOdometro"),
    fotoDe(formData, "fotoDelTicket"),
  ]);

  await ejecutar({
    ruta: RUTA,
    rutaDeError: `${RUTA}/carga`,
    ok: "carga-registrada",
    trabajo: (contexto) =>
      controlDeCombustible.registrar(
        {
          ...carga,
          fotoDelOdometro,
          fotoDelTicket,
          vehiculoId: comoVehiculoId(vehiculoId),
        },
        contexto,
      ),
  });
}
