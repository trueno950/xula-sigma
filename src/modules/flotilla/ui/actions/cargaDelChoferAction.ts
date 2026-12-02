"use server";

import { capturaDeChofer } from "../../composicion";
import { capturarComoChofer } from "./bordeDelChofer";
import { datosDeCarga } from "./campos";
import { fotoDe } from "./fotos";

/** La unidad sale de la URL de la pantalla, no se elige: se omite del esquema. */
const esquema = datosDeCarga.omit({ vehiculoId: true });

export async function cargaDelChoferAction(formData: FormData): Promise<void> {
  const [fotoDelOdometro, fotoDelTicket] = await Promise.all([
    fotoDe(formData, "fotoDelOdometro"),
    fotoDe(formData, "fotoDelTicket"),
  ]);
  await capturarComoChofer({
    formData,
    esquema,
    ok: "carga-registrada",
    trabajo: (identidad, datos) =>
      capturaDeChofer.carga(identidad, {
        ...datos,
        fotoDelOdometro,
        fotoDelTicket,
      }),
  });
}
