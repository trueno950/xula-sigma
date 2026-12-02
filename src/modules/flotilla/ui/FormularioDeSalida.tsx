import { Boton, Campo, CampoDeLista, opcionesEtiquetadas } from "@/shared/ui";
import type { ChoferGuardado, VehiculoGuardado } from "../application";
import {
  ETIQUETA_DE_MOTIVO_DE_VIAJE,
  LIMITES,
  MOTIVOS_DE_VIAJE,
} from "../domain";
import { registrarSalidaAction } from "./actions/registrarSalidaAction";
import { CampoDeFoto } from "./CampoDeFoto";
import { kilometros } from "./formatos";

type Props = {
  /** Solo las unidades activas y sin viaje abierto. */
  vehiculos: readonly VehiculoGuardado[];
  /** Solo los choferes activos. */
  choferes: readonly ChoferGuardado[];
};

/**
 * POST nativo. El ultimo km va en la opcion de cada unidad: sin JavaScript
 * no hay otra forma de mostrarlo junto a la que se elige, y es el numero
 * contra el que el servidor valida el km de salida.
 */
export function FormularioDeSalida({ vehiculos, choferes }: Props) {
  return (
    <form action={registrarSalidaAction} className="flex flex-col gap-4">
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
      <CampoDeLista
        id="choferId"
        name="choferId"
        etiqueta="Chofer"
        marcador="Elija quién maneja"
        required={false}
        opciones={choferes.map((chofer) => ({
          valor: chofer.id,
          etiqueta: chofer.nombre,
        }))}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <CampoDeLista
          id="motivo"
          name="motivo"
          etiqueta="Motivo"
          marcador="Elija el motivo"
          required={false}
          opciones={opcionesEtiquetadas(
            MOTIVOS_DE_VIAJE,
            ETIQUETA_DE_MOTIVO_DE_VIAJE,
          )}
        />
        <Campo
          id="kmSalida"
          name="kmSalida"
          etiqueta="Km al salir"
          ayuda="Lo que marca el odómetro ahora. No puede ser menor que el último."
          inputMode="numeric"
          tipografia="dato"
        />
      </div>
      <Campo
        id="destino"
        name="destino"
        etiqueta="Destino"
        ayuda="Lugar o comisaría, por ejemplo Mérida o Kini. Sin nombres de personas ni motivos de salud."
        maxLength={LIMITES.destino.max}
      />
      <CampoDeFoto
        id="fotoDelOdometro"
        name="fotoDelOdometro"
        etiqueta="Foto del odómetro"
        ayuda={"Opcional. Que se lea el kilometraje del tablero."}
      />
      <div>
        <Boton type="submit">Registrar salida</Boton>
      </div>
    </form>
  );
}
