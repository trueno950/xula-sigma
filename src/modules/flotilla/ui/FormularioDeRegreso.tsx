import { fechaYHoraEnMerida } from "@/shared/lib/fecha";
import { Boton, Campo, FichaDeDatos, FilaDeFicha } from "@/shared/ui";
import type { ViajeLeido } from "../application";
import { ETIQUETA_DE_MOTIVO_DE_VIAJE } from "../domain";
import { registrarRegresoAction } from "./actions/registrarRegresoAction";
import { CampoDeFoto } from "./CampoDeFoto";
import { kilometros } from "./formatos";

/** El viaje que regresa, a la vista, y el unico dato que falta: los km. */
export function FormularioDeRegreso({ viaje }: { viaje: ViajeLeido }) {
  return (
    <div className="flex flex-col gap-6">
      <FichaDeDatos>
        <FilaDeFicha etiqueta="Unidad">{`${viaje.numeroEconomico} · ${viaje.descripcion}`}</FilaDeFicha>
        <FilaDeFicha etiqueta="Chofer">{viaje.chofer}</FilaDeFicha>
        <FilaDeFicha etiqueta="Destino">{viaje.destino}</FilaDeFicha>
        <FilaDeFicha etiqueta="Motivo">
          {ETIQUETA_DE_MOTIVO_DE_VIAJE[viaje.motivo]}
        </FilaDeFicha>
        <FilaDeFicha etiqueta="Salió" dato>
          {fechaYHoraEnMerida(viaje.saleEn)}
        </FilaDeFicha>
        <FilaDeFicha etiqueta="Km al salir" dato>
          {kilometros(viaje.kmSalida)}
        </FilaDeFicha>
      </FichaDeDatos>
      <form action={registrarRegresoAction} className="flex flex-col gap-4">
        <input type="hidden" name="viajeId" value={viaje.id} />
        <Campo
          id="kmLlegada"
          name="kmLlegada"
          etiqueta="Km al regresar"
          ayuda={`No puede ser menor que ${kilometros(viaje.kmSalida)}.`}
          inputMode="numeric"
          tipografia="dato"
        />
        <CampoDeFoto
          id="fotoDelOdometro"
          name="fotoDelOdometro"
          etiqueta="Foto del odómetro"
          ayuda={"Opcional. Que se lea el kilometraje del tablero."}
        />
        <div>
          <Boton type="submit">Registrar regreso</Boton>
        </div>
      </form>
    </div>
  );
}
