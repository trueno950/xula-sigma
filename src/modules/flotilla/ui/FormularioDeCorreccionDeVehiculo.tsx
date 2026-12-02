import { Boton } from "@/shared/ui";
import type { VehiculoGuardado } from "../application";
import { corregirVehiculoAction } from "./actions/corregirVehiculoAction";
import { CamposDeVehiculo } from "./CamposDeVehiculo";
import { kilometros } from "./formatos";

/** Los mismos campos del alta, llenos; el odometro se muestra y no se edita. */
export function FormularioDeCorreccionDeVehiculo({
  vehiculo,
}: {
  vehiculo: VehiculoGuardado;
}) {
  return (
    <form action={corregirVehiculoAction} className="flex flex-col gap-4">
      <input type="hidden" name="vehiculoId" value={vehiculo.id} />
      <CamposDeVehiculo valores={vehiculo} />
      <p className="text-[13px] text-caliza-apagada">
        El kilometraje inicial ({kilometros(vehiculo.odometroInicial)}) no se
        corrige: cada viaje parte de él.
      </p>
      <div>
        <Boton type="submit">Guardar corrección</Boton>
      </div>
    </form>
  );
}
