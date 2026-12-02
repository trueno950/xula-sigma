import type { ReactNode } from "react";
import { Campo, CampoDeLista, opcionesEtiquetadas } from "@/shared/ui";
import type { CorreccionDeVehiculo } from "../application";
import {
  ETIQUETA_DE_TIPO_DE_VEHICULO,
  LIMITES,
  TIPOS_DE_VEHICULO,
} from "../domain";

/**
 * Los campos que el alta y la correccion comparten. Ninguno lleva
 * `required` ni `min`: el navegador responderia con su propio mensaje y en
 * su idioma; el servidor valida y vuelve con un codigo del catalogo.
 */
export function CamposDeVehiculo({
  valores,
  alLadoDelTipo,
}: {
  valores?: CorreccionDeVehiculo | undefined;
  /** El odometro del alta, en la misma fila que el tipo. */
  alLadoDelTipo?: ReactNode;
}) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          id="numeroEconomico"
          name="numeroEconomico"
          etiqueta="Número económico"
          ayuda="El número pintado en la unidad, por ejemplo P-03."
          maxLength={LIMITES.numeroEconomico.max}
          autoComplete="off"
          defaultValue={valores?.numeroEconomico}
        />
        <Campo
          id="placas"
          name="placas"
          etiqueta="Placas"
          maxLength={LIMITES.placas.max}
          autoComplete="off"
          defaultValue={valores?.placas}
        />
      </div>
      <Campo
        id="descripcion"
        name="descripcion"
        etiqueta="Marca y modelo"
        ayuda="Por ejemplo: Nissan NP300 2019."
        maxLength={LIMITES.descripcion.max}
        defaultValue={valores?.descripcion}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <CampoDeLista
          id="tipo"
          name="tipo"
          etiqueta="Tipo"
          marcador="Elija el tipo"
          required={false}
          defaultValue={valores?.tipo ?? ""}
          opciones={opcionesEtiquetadas(
            TIPOS_DE_VEHICULO,
            ETIQUETA_DE_TIPO_DE_VEHICULO,
          )}
        />
        {alLadoDelTipo}
      </div>
    </>
  );
}
