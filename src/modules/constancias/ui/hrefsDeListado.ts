import { TAMANO_DE_PAGINA } from "../application/listarConstancias";
import type { FiltrosDeListado } from "../application/puertos";
import type { OrdenDeConstancias } from "../domain";

/** En el orden en que viajan por la URL. */
const CAMPOS_DE_FILTRO = ["estado", "tipo", "desde", "hasta"] as const;

export type CampoDeFiltro = (typeof CAMPOS_DE_FILTRO)[number];

type ParametrosDeListado = {
  readonly filtros?: FiltrosDeListado | undefined;
  readonly q?: string | undefined;
  readonly limite?: number | undefined;
  readonly orden?: OrdenDeConstancias | undefined;
};

/**
 * El `?estado=&tipo=&desde=&hasta=&q=&ordenar=&direccion=&limite=` de `/constancias`, sin
 * cliente (`design.md`, "Filtros", "Buscador" y "Ordenamiento de
 * columnas"): el encabezado ordenable, "Ver mas" y la "x" del chip son
 * links con query params, nunca `useState` -mismo criterio que
 * `reportes/ui/hrefsDeListado.ts`.
 *
 * `limite` se omite cuando es el default para no ensuciar la URL de todo
 * `/constancias` sin filtrar.
 */
export function construirHrefDeListado(
  parametros: ParametrosDeListado,
): string {
  const query = new URLSearchParams();

  for (const campo of CAMPOS_DE_FILTRO) {
    const valor = parametros.filtros?.[campo];
    if (valor) query.set(campo, valor);
  }
  if (parametros.q) query.set("q", parametros.q);
  if (parametros.orden) {
    query.set("ordenar", parametros.orden.campo);
    query.set("direccion", parametros.orden.direccion);
  }
  if (parametros.limite && parametros.limite !== TAMANO_DE_PAGINA) {
    query.set("limite", String(parametros.limite));
  }

  const cadena = query.toString();
  return cadena ? `/constancias?${cadena}` : "/constancias";
}

/**
 * El link "Ver mas": mismos filtros, busqueda y orden, `limite` actual mas
 * un tamano de pagina. Nunca resta ni reinicia.
 */
export function hrefDeVerMas(parametros: ParametrosDeListado): string {
  const limiteActual = parametros.limite ?? TAMANO_DE_PAGINA;

  return construirHrefDeListado({
    ...parametros,
    limite: limiteActual + TAMANO_DE_PAGINA,
  });
}

/**
 * La "x" del chip de busqueda (`design.md`, "Filtros"): quita solo la
 * busqueda y conserva el filtro de estado y el orden pedido -el chip del
 * estado hace lo mismo con su propio eje-.
 */
export function hrefSinBusqueda({
  filtros,
  orden,
}: ParametrosDeListado): string {
  return construirHrefDeListado({ filtros, orden });
}

/**
 * La "x" del chip de un filtro: quita solo `campo` y conserva los demas
 * filtros, la busqueda y el orden pedido; `limite` se suelta a proposito,
 * mismo criterio que `hrefSinFiltro` de `reportes`: una navegacion que
 * cambia el criterio de filtrado vuelve a la primera pagina.
 */
export function hrefSinFiltro(
  { filtros, q, orden }: ParametrosDeListado,
  campo: CampoDeFiltro,
): string {
  const { [campo]: _quitado, ...resto } = filtros ?? {};
  return construirHrefDeListado({ filtros: resto, q, orden });
}
