import { fechaCivilCorta } from "@/shared/lib/fecha";
import { ChipDeFiltro } from "@/shared/ui";
import type { FiltrosDeListado } from "../application/puertos";
import {
  ETIQUETA_CORTA_DE_TIPO_DE_DOCUMENTO,
  ETIQUETA_DE_ESTADO_DE_CONSTANCIA,
  type OrdenDeConstancias,
} from "../domain";
import { descripcionDelOrdenDeConstancias } from "./descripcionDeFiltros";
import {
  type CampoDeFiltro,
  hrefSinBusqueda,
  hrefSinFiltro,
} from "./hrefsDeListado";

type Props = {
  /** Cuantas constancias trae la pagina que se esta viendo. */
  total: number;
  filtros: FiltrosDeListado;
  /** El `?q=` que produjo esta lista, si lo hubo. */
  q?: string | undefined;
  orden?: OrdenDeConstancias | undefined;
};

/** Un chip por filtro puesto, en el orden del formulario. */
function chipsDeFiltros({ estado, tipo, desde, hasta }: FiltrosDeListado) {
  const chips: { campo: CampoDeFiltro; etiqueta: string }[] = [];
  if (estado)
    chips.push({
      campo: "estado",
      etiqueta: `Estado: ${ETIQUETA_DE_ESTADO_DE_CONSTANCIA[estado]}`,
    });
  if (tipo)
    chips.push({
      campo: "tipo",
      etiqueta: `Tipo: ${ETIQUETA_CORTA_DE_TIPO_DE_DOCUMENTO[tipo]}`,
    });
  if (desde)
    chips.push({ campo: "desde", etiqueta: `Desde ${fechaCivilCorta(desde)}` });
  if (hasta)
    chips.push({ campo: "hasta", etiqueta: `Hasta ${fechaCivilCorta(hasta)}` });
  return chips;
}

/**
 * La linea de resultado de S2: cuantas constancias, con que busqueda, con
 * que orden, y un chip por cada filtro puesto -cada uno se quita solo a si
 * mismo y conserva los demas-.
 *
 * El numero es el de la pagina, no el del municipio: `listarConstancias` y
 * `buscarConstancias` piden `limite + 1` filas y no hacen un `COUNT(*)`,
 * asi que el total del municipio solo existe cuando no hay otra pagina
 * (`PieDeConstancias`). Mismo criterio que `padron/ui/ResumenDeListado`.
 */
export function ResumenDeConstancias({ total, filtros, q, orden }: Props) {
  const chips = chipsDeFiltros(filtros);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-[15px] text-caliza-tinta">
        <span className="font-mono font-semibold tabular-nums">{total}</span>
        {` ${total === 1 ? "constancia" : "constancias"}`}
        {q ? ` para «${q}»` : null}
        <span className="text-caliza-apagada">
          {` · ${descripcionDelOrdenDeConstancias(orden)}`}
        </span>
      </p>
      {q || chips.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {q ? (
            <ChipDeFiltro
              etiqueta={q}
              hrefQuitar={hrefSinBusqueda({ filtros, orden })}
            />
          ) : null}
          {chips.map(({ campo, etiqueta }) => (
            <ChipDeFiltro
              key={campo}
              etiqueta={etiqueta}
              hrefQuitar={hrefSinFiltro({ filtros, q, orden }, campo)}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

/**
 * El pie de S2: cuanto se esta viendo de la lista. «de N» solo cuando la
 * pagina no tiene siguiente; con «Ver mas» el total del municipio no se
 * conoce -no hay `COUNT`- y prometerlo seria inventarlo.
 */
export function PieDeConstancias({
  total,
  hayMas,
}: {
  total: number;
  hayMas?: boolean | undefined;
}) {
  return (
    <p className="text-[13px] leading-tight text-caliza-apagada">
      Mostrando <span className="font-mono tabular-nums">1–{total}</span>
      {hayMas ? null : (
        <>
          {" de "}
          <span className="font-mono tabular-nums">{total}</span>
        </>
      )}{" "}
      {total === 1 ? "constancia" : "constancias"}
    </p>
  );
}
