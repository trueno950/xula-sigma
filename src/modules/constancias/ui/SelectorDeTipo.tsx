import { Check } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import {
  ETIQUETA_CORTA_DE_TIPO_DE_DOCUMENTO,
  TIPOS_DE_DOCUMENTO,
  type TipoDeDocumento,
} from "../domain";
import { IconoDeConstancia } from "./IconoDeConstancia";

/** Para que sirve cada una, en una linea: lo que la operadora pregunta. */
const DESCRIPCION_DE_TIPO: Record<TipoDeDocumento, string> = {
  VECINDAD: "Que es vecino del municipio, con domicilio y antigüedad.",
  RESIDENCIA: "Dónde vive y desde cuándo, según el registro.",
  ORIGEN: "Que nació en una localidad del municipio.",
  BAJOS_RECURSOS: "Para becas y apoyos. No lleva montos.",
  DEPENDENCIA_ECONOMICA: "Que una persona depende de otra del padrón.",
};

type Props = {
  actual: TipoDeDocumento;
  /** El enlace de cada tipo; la pagina decide que conserva de la URL. */
  hrefDe: (tipo: TipoDeDocumento) => string;
};

/**
 * El tipo se elige con enlaces y no con un `<select>`: cambiarlo cambia los
 * campos del formulario y la hoja de la vista previa, y sin JavaScript eso
 * solo puede ser una navegacion (S8 de `constancias-tipos`).
 */
export function SelectorDeTipo({ actual, hrefDe }: Props) {
  return (
    <nav aria-label="Tipo de constancia">
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {TIPOS_DE_DOCUMENTO.map((tipo) => {
          const elegido = tipo === actual;
          return (
            <li key={tipo}>
              <Link
                href={hrefDe(tipo)}
                aria-current={elegido ? "page" : undefined}
                className={`flex h-full flex-col gap-0.5 rounded-lg border px-3.5 py-2.5 transition-colors ${
                  elegido
                    ? "border-caliza-tinta bg-caliza-superficie"
                    : "border-caliza-divisor bg-caliza-lienzo hover:border-caliza-apagada"
                }`}
              >
                <span className="flex items-center gap-2 text-[15px] font-semibold text-caliza-tinta">
                  <IconoDeConstancia tipo={tipo} />
                  <span className="flex-1">
                    {ETIQUETA_CORTA_DE_TIPO_DE_DOCUMENTO[tipo]}
                  </span>
                  {elegido ? (
                    <Check size={16} weight="bold" aria-hidden="true" />
                  ) : null}
                </span>
                <span className="text-[13px] leading-snug text-caliza-apagada">
                  {DESCRIPCION_DE_TIPO[tipo]}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
