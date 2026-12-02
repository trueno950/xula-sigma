import { Boton } from "@/shared/ui";
import { altaDeChoferAction } from "./actions/altaDeChoferAction";
import { CamposDeChofer } from "./CamposDeChofer";

/** Mismo criterio que `CamposDeVehiculo`: valida el servidor. */
export function FormularioDeAltaDeChofer() {
  return (
    <form action={altaDeChoferAction} className="flex flex-col gap-4">
      <CamposDeChofer />
      <div>
        <Boton type="submit">Registrar chofer</Boton>
      </div>
    </form>
  );
}
