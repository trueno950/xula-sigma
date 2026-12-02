import { FichaDeDatos, FilaDeFicha } from "@/shared/ui";
import type { CargaListada } from "../application";
import { MINIMO_DE_ANTERIORES } from "../domain";
import { anularCargaAction } from "./actions/anularCargaAction";
import { BajaDeRegistro } from "./BajaDeRegistro";
import { kilometros, kmPorLitro, litrosCargados } from "./formatos";
import { ListadoDeCargas } from "./ListadoDeCargas";

type Props = {
  vehiculoId: string;
  rendimientoPromedio: number | null;
  cargas: readonly CargaListada[];
  /** Solo el administrador anula una carga. */
  puedeAnular: boolean;
};

/** El rendimiento de la unidad, sus ultimas cargas y la anulacion. */
export function CombustibleDeVehiculo({
  vehiculoId,
  rendimientoPromedio,
  cargas,
  puedeAnular,
}: Props) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-[1.25rem] font-semibold leading-[1.3] text-caliza-tinta">
        Combustible
      </h2>
      <FichaDeDatos>
        <FilaDeFicha etiqueta="Rendimiento promedio" dato>
          {rendimientoPromedio === null
            ? "Sin datos todavía"
            : kmPorLitro(rendimientoPromedio)}
        </FilaDeFicha>
      </FichaDeDatos>
      <p className="max-w-[65ch] text-[13px] text-caliza-apagada">
        Lo recorrido entre dos cargas, entre los litros de la segunda. Una carga
        se marca «Bajo el promedio» cuando rinde menos del 75% de las anteriores
        de la unidad, a partir de {MINIMO_DE_ANTERIORES}.
      </p>
      {cargas.length === 0 ? (
        <p className="text-[15px] text-caliza-apagada">
          Esta unidad todavía no tiene cargas registradas.
        </p>
      ) : (
        <ListadoDeCargas
          cargas={cargas}
          etiqueta="Últimas cargas de la unidad"
        />
      )}
      {puedeAnular ? (
        <BajaDeRegistro
          titulo="Anular una carga"
          campo="cargaId"
          etiqueta="Carga"
          opciones={cargas.map((carga) => ({
            valor: carga.id,
            etiqueta: `${carga.folio} · ${litrosCargados(carga.litros)} · ${kilometros(carga.km)}`,
          }))}
          accion={anularCargaAction}
          ocultos={{ vehiculoId }}
          confirmacion="Confirmo la anulación. Deja de contar para el kilometraje y el rendimiento; la carga queda en la bitácora."
          boton="Anular carga"
        />
      ) : null}
    </section>
  );
}
