import { nombreCompletoDe } from "@/modules/padron";
import { Boton } from "@/shared/ui";
import { darDeBajaPersonaAction } from "./actions/darDeBajaPersonaAction";

type PersonaDeLaBaja = {
  id: string;
  nombres: string;
  primerApellido: string;
  segundoApellido: string | null;
};

/**
 * S9 de `padron-ux`: la baja separada como acción de peligro y detrás de un
 * divisor, en un `<form>` nativo. La frase de confirmación dice qué se pierde
 * y qué se conserva antes de que el botón se toque.
 *
 * Vive en `territorio` y la ficha del padrón la recibe armada: la acción
 * también cierra la residencia abierta (S1 de `persona-de-baja-coherente`), y
 * `padron` no puede importar `territorio`.
 */
export function DarDeBajaPersona({ persona }: { persona: PersonaDeLaBaja }) {
  return (
    <form action={darDeBajaPersonaAction} className="flex flex-col gap-3.5">
      <input type="hidden" name="personaId" value={persona.id} />
      <p className="text-[15px] text-caliza-tinta">
        {`Se da de baja a ${nombreCompletoDe(persona)} del padrón: deja de ` +
          "aparecer en el listado, ya no se le pueden emitir constancias y su " +
          "residencia actual se cierra hoy. Su historial de residencias se conserva."}
      </p>
      <Boton type="submit" variante="peligro">
        Dar de baja
      </Boton>
    </form>
  );
}
