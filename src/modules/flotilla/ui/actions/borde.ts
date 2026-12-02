import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { contextoActual } from "@/shared/auth";
import type { ContextoActual } from "@/shared/auth/contexto";
import {
  type CodigoDeConfirmacion,
  type CodigoDeError,
  codigoDeError,
} from "../mensajesDeFlotilla";

type Envio = {
  /** La pantalla a la que se vuelve, con error o con confirmacion. */
  ruta: string;
  ok: CodigoDeConfirmacion;
  /** Donde se corrige el rechazo, si no es `ruta`: el formulario mismo. */
  rutaDeError?: string;
  /**
   * Donde cae un registro que ya no existe. El formulario de una correccion
   * responde 404 para una unidad de baja, asi que su rechazo no puede volver
   * ahi: se perderia el mensaje.
   */
  rutaSiNoExiste?: string;
  trabajo: (contexto: ContextoActual) => Promise<unknown>;
};

export const volverConError = (ruta: string, codigo: CodigoDeError): never =>
  redirect(`${ruta}?error=${codigo}`);

/**
 * El tramo comun de toda accion de `flotilla`, despues de validar la forma:
 * la sesion sale del servidor, el error se traduce a un codigo del catalogo
 * -nunca el texto de la excepcion- y el exito vuelve con su confirmacion.
 */
export async function ejecutar({
  ruta,
  ok,
  rutaDeError = ruta,
  rutaSiNoExiste = rutaDeError,
  trabajo,
}: Envio): Promise<void> {
  const contexto = await contextoActual();
  if (!contexto) redirect("/acceso");

  try {
    await trabajo(contexto);
  } catch (error) {
    const codigo = codigoDeError(error);
    volverConError(
      codigo === "no-encontrado" ? rutaSiNoExiste : rutaDeError,
      codigo,
    );
  }

  revalidatePath("/flotilla", "layout");
  redirect(`${ruta}?ok=${ok}`);
}
