"use server";

import { z } from "zod";
import { capturaDeChofer } from "../../composicion";
import { capturarComoChofer } from "./bordeDelChofer";
import { km } from "./campos";
import { fotoDe } from "./fotos";

const esquema = z.object({ kmLlegada: km });

export async function regresoDelChoferAction(
  formData: FormData,
): Promise<void> {
  const fotoDelOdometro = await fotoDe(formData, "fotoDelOdometro");
  await capturarComoChofer({
    formData,
    esquema,
    ok: "regreso-registrado",
    trabajo: (identidad, datos) =>
      capturaDeChofer.regreso(identidad, { ...datos, fotoDelOdometro }),
  });
}
