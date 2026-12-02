import { fechaCivilCorta } from "@/shared/lib/fecha";
import {
  CeldaDeApoyo,
  CeldaPrincipal,
  FilaDeTabla,
  InsigniaDeEstado,
  Tabla,
} from "@/shared/ui";
import type { ChoferGuardado } from "../application";

const COLUMNAS = [
  { clave: "nombre", etiqueta: "Nombre", ancho: "minmax(0,2fr)" },
  { clave: "licencia", etiqueta: "Licencia vence", ancho: "minmax(0,1fr)" },
  { clave: "pin", etiqueta: "Captura en celular", ancho: "minmax(8rem,0.8fr)" },
  { clave: "estado", etiqueta: "Estado", ancho: "minmax(7rem,0.8fr)" },
] as const;

/** Con permiso, la fila de un chofer activo lleva a corregir sus datos. */
export function ListadoDeChoferes({
  choferes,
  puedeCorregir = false,
}: {
  choferes: readonly ChoferGuardado[];
  puedeCorregir?: boolean;
}) {
  return (
    <Tabla etiqueta="Choferes del municipio" columnas={COLUMNAS}>
      {choferes.map((chofer) => (
        <FilaDeTabla
          key={chofer.id}
          {...(puedeCorregir && !chofer.bajaEn
            ? {
                href: `/flotilla/choferes/${chofer.id}/corregir`,
                etiquetaAccesible: `Corregir los datos de ${chofer.nombre}`,
              }
            : {})}
        >
          <CeldaPrincipal>{chofer.nombre}</CeldaPrincipal>
          <CeldaDeApoyo>
            {chofer.licenciaVence
              ? fechaCivilCorta(chofer.licenciaVence)
              : "Sin capturar"}
          </CeldaDeApoyo>
          <CeldaDeApoyo>{chofer.tienePin ? "Con PIN" : "Sin PIN"}</CeldaDeApoyo>
          <span>
            <InsigniaDeEstado
              tono={chofer.bajaEn ? "neutro" : "exito"}
              etiqueta={chofer.bajaEn ? "De baja" : "Activo"}
            />
          </span>
        </FilaDeTabla>
      ))}
    </Tabla>
  );
}
