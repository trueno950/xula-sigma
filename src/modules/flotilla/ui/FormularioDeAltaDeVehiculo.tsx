import { Boton, Campo } from "@/shared/ui";
import { altaDeVehiculoAction } from "./actions/altaDeVehiculoAction";
import { CamposDeVehiculo } from "./CamposDeVehiculo";

/** POST nativo sin `use client`; los campos explican por que no validan. */
export function FormularioDeAltaDeVehiculo() {
  return (
    <form action={altaDeVehiculoAction} className="flex flex-col gap-4">
      <CamposDeVehiculo
        alLadoDelTipo={
          <Campo
            id="odometroInicial"
            name="odometroInicial"
            etiqueta="Kilometraje actual"
            ayuda="Lo que marca el odómetro hoy. Después ya no se corrige: cada viaje parte de aquí."
            inputMode="numeric"
            tipografia="dato"
          />
        }
      />
      <div>
        <Boton type="submit">Registrar vehículo</Boton>
      </div>
    </form>
  );
}
