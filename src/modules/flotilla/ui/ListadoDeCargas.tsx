import { fechaYHoraEnMerida } from "@/shared/lib/fecha";
import {
  CeldaDeApoyo,
  CeldaDeDato,
  CeldaPrincipal,
  FilaDeTabla,
  InsigniaDeEstado,
  Tabla,
} from "@/shared/ui";
import type { CargaListada } from "../application";
import { EvidenciaDeCaptura } from "./EnlacesDeFotos";
import { kilometros, kmPorLitro, litrosCargados } from "./formatos";

const COLUMNAS = [
  { clave: "cargo", etiqueta: "Cargó", ancho: "minmax(10.5rem,1fr)" },
  { clave: "unidad", etiqueta: "Unidad", ancho: "minmax(0,0.9fr)" },
  { clave: "litros", etiqueta: "Litros", ancho: "minmax(6rem,0.7fr)" },
  { clave: "km", etiqueta: "Km", ancho: "minmax(7rem,0.8fr)" },
  { clave: "folio", etiqueta: "Folio", ancho: "minmax(0,0.8fr)" },
  { clave: "rendimiento", etiqueta: "Rendimiento", ancho: "minmax(9rem,1fr)" },
  { clave: "fotos", etiqueta: "Evidencia", ancho: "minmax(8rem,0.9fr)" },
] as const;

/**
 * Cada carga con su rendimiento. La que queda bajo el promedio de su unidad
 * lo dice con texto en la insignia, no solo con color.
 */
export function ListadoDeCargas({
  cargas,
  etiqueta = "Cargas de combustible",
}: {
  cargas: readonly CargaListada[];
  etiqueta?: string;
}) {
  return (
    <Tabla etiqueta={etiqueta} columnas={COLUMNAS}>
      {cargas.map((carga) => (
        <FilaDeTabla key={carga.id}>
          <CeldaDeDato>{fechaYHoraEnMerida(carga.cargadaEn)}</CeldaDeDato>
          <CeldaPrincipal>{carga.numeroEconomico}</CeldaPrincipal>
          <CeldaDeDato>{litrosCargados(carga.litros)}</CeldaDeDato>
          <CeldaDeDato>{kilometros(carga.km)}</CeldaDeDato>
          <CeldaDeApoyo>{carga.folio}</CeldaDeApoyo>
          <Rendimiento carga={carga} />
          <EvidenciaDeCaptura
            fotos={carga.fotos}
            capturadoPorChofer={carga.capturadoPorChofer}
          />
        </FilaDeTabla>
      ))}
    </Tabla>
  );
}

function Rendimiento({ carga }: { carga: CargaListada }) {
  if (carga.rendimiento === null) {
    return <CeldaDeApoyo>Primera carga</CeldaDeApoyo>;
  }
  if (!carga.bajoPromedio) {
    return <CeldaDeDato>{kmPorLitro(carga.rendimiento)}</CeldaDeDato>;
  }
  return (
    <span className="flex flex-wrap items-center gap-2">
      <CeldaDeDato>{kmPorLitro(carga.rendimiento)}</CeldaDeDato>
      <InsigniaDeEstado tono="aviso" etiqueta="Bajo el promedio" />
    </span>
  );
}
