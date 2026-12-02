import { Boton } from "@/shared/ui";
import type { ChoferGuardado } from "../application";
import { corregirChoferAction } from "./actions/corregirChoferAction";
import { CamposDeChofer } from "./CamposDeChofer";

export function FormularioDeCorreccionDeChofer({
  chofer,
}: {
  chofer: ChoferGuardado;
}) {
  return (
    <form action={corregirChoferAction} className="flex flex-col gap-4">
      <input type="hidden" name="choferId" value={chofer.id} />
      <CamposDeChofer valores={chofer} />
      <div>
        <Boton type="submit">Guardar corrección</Boton>
      </div>
    </form>
  );
}
