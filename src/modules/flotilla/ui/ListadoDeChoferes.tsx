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
  { clave: "estado", etiqueta: "Estado", ancho: "minmax(7rem,0.8fr)" },
] as const;

export function ListadoDeChoferes({
  choferes,
}: {
  choferes: readonly ChoferGuardado[];
}) {
  return (
    <Tabla etiqueta="Choferes del municipio" columnas={COLUMNAS}>
      {choferes.map((chofer) => (
        <FilaDeTabla key={chofer.id}>
          <CeldaPrincipal>{chofer.nombre}</CeldaPrincipal>
          <CeldaDeApoyo>
            {chofer.licenciaVence
              ? fechaCivilCorta(chofer.licenciaVence)
              : "Sin capturar"}
          </CeldaDeApoyo>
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
