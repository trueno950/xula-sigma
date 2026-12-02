"use server";

import { z } from "zod";
import { gestionDeVehiculos } from "../../composicion";
import { comoVehiculoId } from "../../domain";
import { ejecutar, volverConError } from "./borde";
import { datosDeVehiculo } from "./campos";

const esquema = datosDeVehiculo.extend({ vehiculoId: z.uuid() });

export async function corregirVehiculoAction(
  formData: FormData,
): Promise<void> {
  const entrada = Object.fromEntries(formData);
  const id = z.uuid().safeParse(entrada.vehiculoId);
  // Sin un id valido no hay ficha a la cual volver.
  if (!id.success)
    return volverConError("/flotilla/vehiculos", "datos-invalidos");
  const ficha = `/flotilla/vehiculos/${id.data}`;

  const analisis = esquema.safeParse(entrada);
  if (!analisis.success)
    return volverConError(`${ficha}/corregir`, "datos-invalidos");
  const { vehiculoId, ...datos } = analisis.data;

  await ejecutar({
    ruta: ficha,
    rutaDeError: `${ficha}/corregir`,
    ok: "vehiculo-corregido",
    trabajo: (contexto) =>
      gestionDeVehiculos.corregir(comoVehiculoId(vehiculoId), datos, contexto),
  });
}
