import {
  CornersIn,
  CornersOut,
  Crosshair,
  Printer,
  Ruler,
  Stack,
} from "@phosphor-icons/react/ssr";
import type { ComponentType, ReactNode } from "react";
import { ANILLO_DE_FOCO } from "@/shared/ui/estilos";
import type { CapasDelMapa } from "./mapaLeaflet";

type Props = {
  pantallaCompleta: boolean;
  onPantallaCompleta: () => void;
  onUbicar: () => void;
  midiendo: boolean;
  onMedir: () => void;
  onImprimir: () => void;
  capas: CapasDelMapa;
  onCapas: (capas: CapasDelMapa) => void;
};

const CLASES_DE_BOTON = `flex h-9 w-9 items-center justify-center text-caliza-tinta transition-[color,background-color] duration-150 ease-salida hover:bg-caliza-superficie aria-pressed:bg-marca-suave ${ANILLO_DE_FOCO}`;

function Herramienta({
  etiqueta,
  Icono,
  onClick,
  presionada,
}: {
  etiqueta: string;
  Icono: ComponentType<{ size?: number; "aria-hidden"?: "true" }>;
  onClick: () => void;
  presionada?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={etiqueta}
      title={etiqueta}
      {...(presionada === undefined ? {} : { "aria-pressed": presionada })}
      onClick={onClick}
      className={CLASES_DE_BOTON}
    >
      <Icono size={20} aria-hidden="true" />
    </button>
  );
}

const ETIQUETAS_DE_CAPA: Readonly<Record<keyof CapasDelMapa, string>> = {
  pines: "Pines",
  calor: "Mapa de calor",
  nombres: "Nombres de calles",
};

function Capas({
  capas,
  onCapas,
}: Pick<Props, "capas" | "onCapas">): ReactNode {
  return (
    <details className="relative">
      <summary
        aria-label="Capas"
        title="Capas"
        className={`${CLASES_DE_BOTON} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}
      >
        <Stack size={20} aria-hidden="true" />
      </summary>
      <fieldset className="absolute top-0 right-11 flex w-52 flex-col gap-2 rounded-md border border-caliza-borde bg-caliza-lienzo p-3 shadow-reposo">
        <legend className="sr-only">Capas del mapa</legend>
        {(Object.keys(ETIQUETAS_DE_CAPA) as (keyof CapasDelMapa)[]).map(
          (clave) => (
            <label
              key={clave}
              className="flex items-center gap-2 text-[14px] text-caliza-tinta"
            >
              <input
                type="checkbox"
                checked={capas[clave]}
                onChange={(evento) =>
                  onCapas({ ...capas, [clave]: evento.currentTarget.checked })
                }
                className="h-4 w-4 accent-marca"
              />
              {ETIQUETAS_DE_CAPA[clave]}
            </label>
          ),
        )}
      </fieldset>
    </details>
  );
}

/**
 * Las herramientas del mapa (`herramientas-del-mapa`, S1, S3, S5, S7 y S8),
 * a la derecha, debajo de «Ver todo el territorio»: una columna de botones de
 * icono. A la izquierda, debajo del zoom, la leyenda abierta les pasaba por
 * encima en un mapa de menos de 650 px de alto.
 * Cada uno lleva su nombre en `aria-label` y en `title`, porque un icono solo
 * no se entiende sin pasar el puntero.
 *
 * Un nivel por encima de la leyenda (`z-[1000]`): el menu de capas se abre
 * hacia la izquierda y puede caer sobre ella.
 */
export function BarraDeHerramientas(props: Props) {
  return (
    <div
      role="toolbar"
      aria-label="Herramientas del mapa"
      aria-orientation="vertical"
      data-no-imprimir
      className="pointer-events-auto absolute top-16 right-3 z-[1001] flex flex-col divide-y divide-caliza-divisor rounded-md border-2 border-black/20 bg-caliza-lienzo bg-clip-padding"
    >
      <Herramienta
        etiqueta={
          props.pantallaCompleta
            ? "Salir de pantalla completa"
            : "Pantalla completa"
        }
        Icono={props.pantallaCompleta ? CornersIn : CornersOut}
        onClick={props.onPantallaCompleta}
      />
      <Herramienta
        etiqueta="Mi ubicación"
        Icono={Crosshair}
        onClick={props.onUbicar}
      />
      <Herramienta
        etiqueta="Medir distancia y área"
        Icono={Ruler}
        onClick={props.onMedir}
        presionada={props.midiendo}
      />
      <Capas capas={props.capas} onCapas={props.onCapas} />
      <Herramienta
        etiqueta="Imprimir el mapa"
        Icono={Printer}
        onClick={props.onImprimir}
      />
    </div>
  );
}
