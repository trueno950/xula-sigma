import {
  CeldaDeApoyo,
  CeldaDeDato,
  CeldaPrincipal,
  FilaDeTabla,
  InsigniaDeEstado,
  Tabla,
} from "@/shared/ui";
import type { VehiculoGuardado } from "../application";
import { ETIQUETA_DE_TIPO_DE_VEHICULO } from "../domain";
import { kilometros } from "./formatos";

const COLUMNAS = [
  { clave: "numero", etiqueta: "Número", ancho: "minmax(5rem,0.6fr)" },
  { clave: "unidad", etiqueta: "Unidad", ancho: "minmax(0,1.6fr)" },
  { clave: "tipo", etiqueta: "Tipo", ancho: "minmax(0,0.8fr)" },
  { clave: "km", etiqueta: "Último km", ancho: "minmax(6rem,0.7fr)" },
  { clave: "estado", etiqueta: "Estado", ancho: "minmax(7rem,0.8fr)" },
] as const;

const estadoDe = (vehiculo: VehiculoGuardado) => {
  if (vehiculo.bajaEn) return { tono: "neutro", etiqueta: "De baja" } as const;
  if (vehiculo.enViaje) return { tono: "aviso", etiqueta: "En viaje" } as const;
  return { tono: "exito", etiqueta: "Disponible" } as const;
};

export function ListadoDeVehiculos({
  vehiculos,
}: {
  vehiculos: readonly VehiculoGuardado[];
}) {
  return (
    <Tabla etiqueta="Vehículos del municipio" columnas={COLUMNAS}>
      {vehiculos.map((vehiculo) => {
        const estado = estadoDe(vehiculo);
        return (
          <FilaDeTabla
            key={vehiculo.id}
            href={`/flotilla/vehiculos/${vehiculo.id}`}
            etiquetaAccesible={`Ver la ficha de ${vehiculo.numeroEconomico}, ${vehiculo.descripcion}`}
          >
            <CeldaPrincipal>{vehiculo.numeroEconomico}</CeldaPrincipal>
            <CeldaDeApoyo>{`${vehiculo.descripcion} · ${vehiculo.placas}`}</CeldaDeApoyo>
            <CeldaDeApoyo>
              {ETIQUETA_DE_TIPO_DE_VEHICULO[vehiculo.tipo]}
            </CeldaDeApoyo>
            <CeldaDeDato>{kilometros(vehiculo.ultimoKm)}</CeldaDeDato>
            <span>
              <InsigniaDeEstado {...estado} />
            </span>
          </FilaDeTabla>
        );
      })}
    </Tabla>
  );
}
