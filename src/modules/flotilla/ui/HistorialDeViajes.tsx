import { fechaYHoraEnMerida } from "@/shared/lib/fecha";
import {
  CeldaDeApoyo,
  CeldaDeDato,
  CeldaPrincipal,
  FilaDeTabla,
  InsigniaDeEstado,
  Tabla,
} from "@/shared/ui";
import type { ViajeLeido } from "../application";
import { ETIQUETA_DE_MOTIVO_DE_VIAJE, kmRecorridos } from "../domain";
import { EvidenciaDeCaptura } from "./EnlacesDeFotos";
import { kilometros } from "./formatos";

const COLUMNAS = [
  { clave: "salio", etiqueta: "Salió", ancho: "minmax(10.5rem,1fr)" },
  { clave: "unidad", etiqueta: "Unidad", ancho: "minmax(0,1.2fr)" },
  { clave: "chofer", etiqueta: "Chofer", ancho: "minmax(0,1.1fr)" },
  { clave: "destino", etiqueta: "Destino y motivo", ancho: "minmax(0,1.5fr)" },
  { clave: "km", etiqueta: "Km recorridos", ancho: "minmax(7rem,0.8fr)" },
  { clave: "fotos", etiqueta: "Evidencia", ancho: "minmax(8rem,0.9fr)" },
] as const;

/** Cada viaje con sus km; uno sin regreso lo dice con texto, no con un cero. */
export function HistorialDeViajes({
  viajes,
  etiqueta = "Historial de viajes",
}: {
  viajes: readonly ViajeLeido[];
  etiqueta?: string;
}) {
  return (
    <Tabla etiqueta={etiqueta} columnas={COLUMNAS}>
      {viajes.map((viaje) => {
        const km = kmRecorridos(viaje);
        return (
          <FilaDeTabla key={viaje.id}>
            <CeldaDeDato>{fechaYHoraEnMerida(viaje.saleEn)}</CeldaDeDato>
            <CeldaPrincipal>{viaje.numeroEconomico}</CeldaPrincipal>
            <CeldaDeApoyo>{viaje.chofer}</CeldaDeApoyo>
            <CeldaDeApoyo>
              {`${viaje.destino} · ${ETIQUETA_DE_MOTIVO_DE_VIAJE[viaje.motivo]}`}
            </CeldaDeApoyo>
            {km === null ? (
              <span>
                <InsigniaDeEstado tono="aviso" etiqueta="En camino" />
              </span>
            ) : (
              <CeldaDeDato>{kilometros(km)}</CeldaDeDato>
            )}
            <EvidenciaDeCaptura
              fotos={viaje.fotos}
              capturadoPorChofer={viaje.capturadoPorChofer}
            />
          </FilaDeTabla>
        );
      })}
    </Tabla>
  );
}
