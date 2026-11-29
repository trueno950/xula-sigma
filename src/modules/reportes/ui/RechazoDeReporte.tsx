import { Boton, Campo, CampoDeLista, opcionesEtiquetadas } from "@/shared/ui";
import { ETIQUETA_DE_MOTIVO_DE_RECHAZO, MOTIVOS_DE_RECHAZO } from "../domain";
import { cambiarEstadoAction } from "./actions/cambiarEstadoAction";
import { Desplegable } from "./DesplegableDeAccion";

/**
 * «Rechazar reporte…», al final del panel y tras un divisor: es destructivo y
 * nunca puede quedar al lado del paso siguiente. Sin JavaScript no hay campo
 * condicional, asi que el folio del original queda visible y el servidor
 * rechaza la combinacion (design.md seccion 15).
 */
export function RechazoDeReporte({ reporteId }: { reporteId: string }) {
  return (
    <div className="mt-1 border-t border-caliza-divisor pt-4">
      <Desplegable etiqueta="Rechazar reporte…" peligro>
        <form action={cambiarEstadoAction} className="flex flex-col gap-3">
          <input type="hidden" name="id" value={reporteId} />
          <input type="hidden" name="estadoNuevo" value="RECHAZADO" />
          <CampoDeLista
            id={`motivo-${reporteId}`}
            name="motivoDeRechazo"
            etiqueta="Motivo de rechazo"
            marcador="Seleccione un motivo"
            opciones={opcionesEtiquetadas(
              MOTIVOS_DE_RECHAZO,
              ETIQUETA_DE_MOTIVO_DE_RECHAZO,
            )}
          />
          <Campo
            id={`original-${reporteId}`}
            name="folioDelOriginal"
            etiqueta="Folio del reporte original"
            placeholder="REP-AAAA-000123"
            ayuda="Solo si el motivo es Duplicado."
            tipografia="dato"
            autoComplete="off"
          />
          <Boton type="submit" variante="peligro">
            Rechazar reporte
          </Boton>
        </form>
      </Desplegable>
    </div>
  );
}
