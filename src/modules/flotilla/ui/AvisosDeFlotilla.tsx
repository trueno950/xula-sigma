import { Aviso } from "@/shared/ui";
import { mensajeDeConfirmacion, mensajeDeError } from "./mensajesDeFlotilla";

/** El `?error=` y el `?ok=` de la URL, si son del catalogo. */
export function AvisosDeFlotilla({
  error,
  ok,
}: {
  error?: string | undefined;
  ok?: string | undefined;
}) {
  const textoDeError = mensajeDeError(error);
  const textoDeOk = mensajeDeConfirmacion(ok);

  return (
    <>
      {textoDeError ? <Aviso tono="error">{textoDeError}</Aviso> : null}
      {textoDeOk ? <Aviso tono="exito">{textoDeOk}</Aviso> : null}
    </>
  );
}
