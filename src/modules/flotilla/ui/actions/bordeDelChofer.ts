import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { origenDelRequest } from "@/shared/auth/origen";
import { exigirAyuntamiento } from "@/shared/tenancy/contexto";
import type { IdentidadDeChofer } from "../../application";
import { comoChoferId, comoVehiculoId } from "../../domain";
import {
  type CodigoDeConfirmacion,
  type CodigoDeError,
  codigoDeError,
} from "../mensajesDeFlotilla";

/** Precedente exacto: `api/auth/[...all]/route.ts`. */
const ipDe = (cabeceras: Headers) =>
  cabeceras.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "sin-ip";

const unidad = z.object({ vehiculoId: z.uuid() });
const chofer = z.object({
  choferId: z.uuid(),
  pin: z.string().max(20),
});

type Captura<T> = {
  formData: FormData;
  esquema: z.ZodType<T>;
  ok: CodigoDeConfirmacion;
  trabajo: (identidad: IdentidadDeChofer, datos: T) => Promise<unknown>;
};

/**
 * El tramo comun de las tres capturas del chofer, sin sesion. El municipio
 * sale del subdominio, nunca del formulario (regla 4); el chofer y su PIN si
 * vienen del formulario, y es el caso de uso el que los verifica. Todo
 * rechazo vuelve a la pantalla de la unidad con un codigo del catalogo.
 */
export async function capturarComoChofer<T>({
  formData,
  esquema,
  ok,
  trabajo,
}: Captura<T>): Promise<void> {
  const entrada = Object.fromEntries(formData);
  const vehiculo = unidad.safeParse(entrada);
  if (!vehiculo.success) redirect("/chofer?error=datos-invalidos");
  const pantalla = `/chofer/${vehiculo.data.vehiculoId}`;
  const volver = (codigo: CodigoDeError): never =>
    redirect(`${pantalla}?error=${codigo}`);

  const quien = chofer.safeParse(entrada);
  if (!quien.success) {
    return volver(entrada.choferId ? "datos-invalidos" : "sin-chofer");
  }
  const datos = esquema.safeParse(entrada);
  if (!datos.success) return volver("datos-invalidos");

  const { id: ayuntamientoId } = await exigirAyuntamiento();
  const cabeceras = await headers();
  try {
    await trabajo(
      {
        ayuntamientoId,
        vehiculoId: comoVehiculoId(vehiculo.data.vehiculoId),
        choferId: comoChoferId(quien.data.choferId),
        pin: quien.data.pin,
        ip: ipDe(cabeceras),
        origen: origenDelRequest(cabeceras),
      },
      datos.data,
    );
  } catch (error) {
    volver(codigoDeError(error));
  }
  redirect(`${pantalla}?ok=${ok}`);
}
