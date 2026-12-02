import { fechaYHoraEnMerida } from "@/shared/lib/fecha";
import {
  CeldaDeApoyo,
  CeldaDeDato,
  CeldaPrincipal,
  FilaDeTabla,
  Tabla,
} from "@/shared/ui";
import type { ViajeLeido } from "../application";
import { kilometros } from "./formatos";

const COLUMNAS = [
  { clave: "unidad", etiqueta: "Unidad", ancho: "minmax(0,1.4fr)" },
  { clave: "chofer", etiqueta: "Chofer", ancho: "minmax(0,1.2fr)" },
  { clave: "destino", etiqueta: "Destino", ancho: "minmax(0,1.2fr)" },
  { clave: "salio", etiqueta: "Salió", ancho: "minmax(10.5rem,1fr)" },
  { clave: "km", etiqueta: "Km al salir", ancho: "minmax(6rem,0.7fr)" },
] as const;

/**
 * Las unidades que estan fuera. Con permiso de captura, cada fila lleva al
 * regreso: es lo que la operadora busca cuando le devuelven las llaves.
 */
export function ViajesEnCamino({
  viajes,
  puedeRegistrar,
}: {
  viajes: readonly ViajeLeido[];
  puedeRegistrar: boolean;
}) {
  return (
    <Tabla etiqueta="Viajes en camino" columnas={COLUMNAS}>
      {viajes.map((viaje) => (
        <FilaDeTabla
          key={viaje.id}
          {...(puedeRegistrar
            ? {
                href: `/flotilla/viajes/${viaje.id}/regreso`,
                etiquetaAccesible: `Registrar regreso de ${viaje.numeroEconomico}, ${viaje.chofer}, a ${viaje.destino}`,
              }
            : {})}
        >
          <CeldaPrincipal>{`${viaje.numeroEconomico} · ${viaje.descripcion}`}</CeldaPrincipal>
          <CeldaDeApoyo>{viaje.chofer}</CeldaDeApoyo>
          <CeldaDeApoyo>{viaje.destino}</CeldaDeApoyo>
          <CeldaDeDato>{fechaYHoraEnMerida(viaje.saleEn)}</CeldaDeDato>
          <CeldaDeDato>{kilometros(viaje.kmSalida)}</CeldaDeDato>
        </FilaDeTabla>
      ))}
    </Tabla>
  );
}
