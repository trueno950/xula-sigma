"use server";

import { gestionDeVehiculos } from "../../composicion";
import { ejecutar, volverConError } from "./borde";
import { datosDeVehiculo, km } from "./campos";

const esquema = datosDeVehiculo.extend({ odometroInicial: km });

const RUTA = "/flotilla/vehiculos";

export async function altaDeVehiculoAction(formData: FormData): Promise<void> {
  const analisis = esquema.safeParse(Object.fromEntries(formData));
  if (!analisis.success)
    return volverConError(`${RUTA}/alta`, "datos-invalidos");

  await ejecutar({
    ruta: RUTA,
    rutaDeError: `${RUTA}/alta`,
    ok: "vehiculo-registrado",
    trabajo: (contexto) => gestionDeVehiculos.alta(analisis.data, contexto),
  });
}
