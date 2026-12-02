import { Boton, Campo, CampoDeLista, opcionesEtiquetadas } from "@/shared/ui";
import {
  ETIQUETA_DE_TIPO_DE_VEHICULO,
  LIMITES,
  TIPOS_DE_VEHICULO,
} from "../domain";
import { altaDeVehiculoAction } from "./actions/altaDeVehiculoAction";

/**
 * POST nativo sin `use client`. Ningun campo lleva `required` ni `min`: el
 * navegador responderia con su propio mensaje y en su idioma; el servidor
 * valida y vuelve con un codigo del catalogo.
 */
export function FormularioDeAltaDeVehiculo() {
  return (
    <form action={altaDeVehiculoAction} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          id="numeroEconomico"
          name="numeroEconomico"
          etiqueta="Número económico"
          ayuda="El número pintado en la unidad, por ejemplo P-03."
          maxLength={LIMITES.numeroEconomico.max}
          autoComplete="off"
        />
        <Campo
          id="placas"
          name="placas"
          etiqueta="Placas"
          maxLength={LIMITES.placas.max}
          autoComplete="off"
        />
      </div>
      <Campo
        id="descripcion"
        name="descripcion"
        etiqueta="Marca y modelo"
        ayuda="Por ejemplo: Nissan NP300 2019."
        maxLength={LIMITES.descripcion.max}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <CampoDeLista
          id="tipo"
          name="tipo"
          etiqueta="Tipo"
          marcador="Elija el tipo"
          required={false}
          opciones={opcionesEtiquetadas(
            TIPOS_DE_VEHICULO,
            ETIQUETA_DE_TIPO_DE_VEHICULO,
          )}
        />
        <Campo
          id="odometroInicial"
          name="odometroInicial"
          etiqueta="Kilometraje actual"
          ayuda="Lo que marca el odómetro hoy. Después ya no se corrige: cada viaje parte de aquí."
          inputMode="numeric"
          tipografia="dato"
        />
      </div>
      <div>
        <Boton type="submit">Registrar vehículo</Boton>
      </div>
    </form>
  );
}
