import { FichaDeDatos, FilaDeFicha } from "@/shared/ui";
import type { FichaDeVehiculo as Ficha } from "../application";
import { ETIQUETA_DE_TIPO_DE_VEHICULO } from "../domain";
import { kilometros } from "./formatos";
import { HistorialDeViajes } from "./HistorialDeViajes";

/** Los datos de la unidad, lo que recorrio este mes y sus ultimos viajes. */
export function FichaDeVehiculo({ ficha }: { ficha: Ficha }) {
  const { vehiculo } = ficha;

  return (
    <div className="flex flex-col gap-6">
      <FichaDeDatos>
        <FilaDeFicha etiqueta="Marca y modelo">
          {vehiculo.descripcion}
        </FilaDeFicha>
        <FilaDeFicha etiqueta="Placas" dato>
          {vehiculo.placas}
        </FilaDeFicha>
        <FilaDeFicha etiqueta="Tipo">
          {ETIQUETA_DE_TIPO_DE_VEHICULO[vehiculo.tipo]}
        </FilaDeFicha>
        <FilaDeFicha etiqueta="Último km" dato>
          {kilometros(vehiculo.ultimoKm)}
        </FilaDeFicha>
        <FilaDeFicha etiqueta="Recorrido este mes" dato>
          {kilometros(ficha.kmDelMes)}
        </FilaDeFicha>
      </FichaDeDatos>
      <section className="flex flex-col gap-3">
        <h2 className="text-[1.25rem] font-semibold leading-[1.3] text-caliza-tinta">
          Últimos viajes
        </h2>
        {ficha.ultimosViajes.length === 0 ? (
          <p className="text-[15px] text-caliza-apagada">
            Esta unidad todavía no sale de viaje.
          </p>
        ) : (
          <HistorialDeViajes
            viajes={ficha.ultimosViajes}
            etiqueta="Últimos viajes de la unidad"
          />
        )}
      </section>
    </div>
  );
}
