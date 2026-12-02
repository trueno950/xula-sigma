"use server";

import { z } from "zod";
import { gestionDeVehiculos } from "../../composicion";
import { LIMITES, TIPOS_DE_VEHICULO } from "../../domain";
import { ejecutar, volverConError } from "./borde";
import { km } from "./campos";

const texto = ({ min, max }: { min: number; max: number }) =>
  z.string().trim().min(min).max(max);

const esquema = z.object({
  numeroEconomico: texto(LIMITES.numeroEconomico),
  placas: texto(LIMITES.placas).transform((placas) => placas.toUpperCase()),
  descripcion: texto(LIMITES.descripcion),
  tipo: z.enum(TIPOS_DE_VEHICULO),
  odometroInicial: km,
});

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
