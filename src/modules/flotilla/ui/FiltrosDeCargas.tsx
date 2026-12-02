import { Boton, CampoDeLista } from "@/shared/ui";
import type {
  FiltrosDeCargas as Filtros,
  VehiculoGuardado,
} from "../application";
import { CampoDeFecha } from "./CampoDeFecha";

/** Mismo criterio que `FiltrosDeViajes`: GET, sin JavaScript. */
export function FiltrosDeCargas({
  filtros,
  vehiculos,
}: {
  filtros: Filtros;
  vehiculos: readonly VehiculoGuardado[];
}) {
  return (
    <form
      method="get"
      action="/flotilla/combustible"
      aria-label="Filtrar cargas"
      className="grid grid-cols-1 items-end gap-3 rounded-lg border border-caliza-divisor bg-caliza-lienzo p-4 shadow-reposo sm:grid-cols-2 lg:grid-cols-[repeat(3,minmax(0,1fr))_auto]"
    >
      <CampoDeLista
        id="filtro-vehiculo"
        name="vehiculoId"
        etiqueta="Unidad"
        marcador="Todas"
        opcional
        defaultValue={filtros.vehiculoId ?? ""}
        opciones={vehiculos.map((v) => ({
          valor: v.id,
          etiqueta: v.numeroEconomico,
        }))}
      />
      <CampoDeFecha
        id="filtro-desde"
        name="desde"
        etiqueta="Cargó desde"
        valor={filtros.desde}
      />
      <CampoDeFecha
        id="filtro-hasta"
        name="hasta"
        etiqueta="Cargó hasta"
        valor={filtros.hasta}
      />
      <div className="[&>button]:w-full">
        <Boton type="submit" variante="secundaria">
          Filtrar
        </Boton>
      </div>
    </form>
  );
}
