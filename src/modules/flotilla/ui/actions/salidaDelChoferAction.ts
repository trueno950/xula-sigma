"use server";

import { z } from "zod";
import { capturaDeChofer } from "../../composicion";
import { LIMITES, MOTIVOS_DE_VIAJE } from "../../domain";
import { capturarComoChofer } from "./bordeDelChofer";
import { km } from "./campos";
import { fotoDe } from "./fotos";

const esquema = z.object({
  motivo: z.enum(MOTIVOS_DE_VIAJE),
  destino: z.string().trim().min(LIMITES.destino.min).max(LIMITES.destino.max),
  kmSalida: km,
});

export async function salidaDelChoferAction(formData: FormData): Promise<void> {
  const fotoDelOdometro = await fotoDe(formData, "fotoDelOdometro");
  await capturarComoChofer({
    formData,
    esquema,
    ok: "salida-registrada",
    trabajo: (identidad, datos) =>
      capturaDeChofer.salida(identidad, { ...datos, fotoDelOdometro }),
  });
}
