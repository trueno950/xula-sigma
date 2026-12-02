import { Boton, Campo } from "@/shared/ui";
import { LIMITES } from "../domain";
import { altaDeChoferAction } from "./actions/altaDeChoferAction";

/** Mismo criterio que `FormularioDeAltaDeVehiculo`: valida el servidor. */
export function FormularioDeAltaDeChofer() {
  return (
    <form action={altaDeChoferAction} className="flex flex-col gap-4">
      <Campo
        id="nombre"
        name="nombre"
        etiqueta="Nombre completo"
        maxLength={LIMITES.nombreDeChofer.max}
        autoComplete="off"
      />
      <Campo
        id="licenciaVence"
        name="licenciaVence"
        type="date"
        etiqueta="Vencimiento de la licencia (opcional)"
      />
      <div>
        <Boton type="submit">Registrar chofer</Boton>
      </div>
    </form>
  );
}
