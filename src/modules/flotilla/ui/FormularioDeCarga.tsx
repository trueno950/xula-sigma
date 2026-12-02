import { Boton, Campo, CampoDeLista } from "@/shared/ui";
import type { VehiculoGuardado } from "../application";
import { LIMITES } from "../domain";
import { registrarCargaAction } from "./actions/registrarCargaAction";
import { CampoDeFoto } from "./CampoDeFoto";
import { kilometros } from "./formatos";

/**
 * POST nativo, mismo criterio que `FormularioDeSalida`: el ultimo km va en
 * la opcion de cada unidad, porque es contra lo que el servidor valida.
 */
export function FormularioDeCarga({
  vehiculos,
}: {
  /** Solo las unidades activas. */
  vehiculos: readonly VehiculoGuardado[];
}) {
  return (
    <form action={registrarCargaAction} className="flex flex-col gap-4">
      <CampoDeLista
        id="vehiculoId"
        name="vehiculoId"
        etiqueta="Vehículo"
        marcador="Elija la unidad"
        required={false}
        opciones={vehiculos.map((vehiculo) => ({
          valor: vehiculo.id,
          etiqueta: `${vehiculo.numeroEconomico} · ${vehiculo.descripcion} (último: ${kilometros(vehiculo.ultimoKm)})`,
        }))}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          id="litros"
          name="litros"
          etiqueta="Litros cargados"
          ayuda="Como viene en el ticket, hasta dos decimales. Se asume tanque lleno."
          inputMode="decimal"
          tipografia="dato"
        />
        <Campo
          id="km"
          name="km"
          etiqueta="Km del odómetro"
          ayuda="Lo que marca al cargar. No puede ser menor que el último."
          inputMode="numeric"
          tipografia="dato"
        />
      </div>
      <Campo
        id="folio"
        name="folio"
        etiqueta="Folio del vale o ticket"
        maxLength={LIMITES.folioDeCarga.max}
        autoComplete="off"
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <CampoDeFoto
          id="fotoDelOdometro"
          name="fotoDelOdometro"
          etiqueta="Foto del odómetro"
          ayuda={"Opcional. Que se lea el kilometraje del tablero."}
        />
        <CampoDeFoto
          id="fotoDelTicket"
          name="fotoDelTicket"
          etiqueta="Foto del ticket o vale"
          ayuda="Opcional. Que se lean los litros y el folio."
        />
      </div>
      <div>
        <Boton type="submit">Registrar carga</Boton>
      </div>
    </form>
  );
}
