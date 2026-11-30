import { ANILLO_DE_FOCO } from "@/shared/ui/estilos";
import {
  FONDOS_DEL_MAPA,
  type FondoDeMapa,
  ORDEN_DE_FONDOS,
} from "./fondosDelMapa";

type Props = {
  fondo: FondoDeMapa;
  onCambio: (fondo: FondoDeMapa) => void;
};

/**
 * Un grupo de botones con `aria-pressed` y no un `<select>`: son tres
 * opciones que se comparan mirando el mapa, y tenerlas a la vista ahorra un
 * clic por cada vistazo. Va dentro de la isla cliente: sin JavaScript no hay
 * mapa al que cambiarle el fondo.
 */
export function SelectorDeFondo({ fondo, onCambio }: Props) {
  return (
    <fieldset className="flex rounded-md border border-caliza-borde bg-caliza-lienzo p-0.5">
      <legend className="sr-only">Fondo del mapa</legend>
      {ORDEN_DE_FONDOS.map((clave) => {
        const elegido = clave === fondo;
        return (
          <button
            key={clave}
            type="button"
            aria-pressed={elegido}
            onClick={() => onCambio(clave)}
            className={`h-8 rounded-[6px] px-3 text-[13px] font-semibold transition-[color,background-color] duration-150 ease-salida ${ANILLO_DE_FOCO} ${
              elegido
                ? "bg-marca-suave text-caliza-tinta"
                : "text-caliza-apagada hover:bg-caliza-superficie hover:text-caliza-tinta"
            }`}
          >
            {FONDOS_DEL_MAPA[clave].etiqueta}
          </button>
        );
      })}
    </fieldset>
  );
}
