/** Un pin ya proyectado a pixeles de pantalla, al zoom de ese momento. */
export type PuntoEnPantalla = { clave: string; x: number; y: number };

/**
 * S9: agrupa los pines que en pantalla quedan a menos de `radio` pixeles.
 *
 * Es el algoritmo de cuadricula voraz de las librerias de agrupacion, sin la
 * cuadricula: cada pin libre abre un grupo y se lleva a los libres que tiene
 * cerca. El radio se mide desde el que abrio el grupo y no se encadena, asi
 * que una fila de calles no se vuelve una sola burbuja que cubre medio
 * pueblo. El orden de entrada se conserva: es el de las filas del panel, y
 * con el mismo zoom el mismo dibujo da las mismas burbujas.
 *
 * Es cuadratico en el numero de pines. Un municipio de los que atiende XULA
 * tiene cientos de calles con hechos, no decenas de miles; si eso cambia, se
 * cambia este archivo y no sus llamadores.
 */
export function agruparPorCercania(
  puntos: readonly PuntoEnPantalla[],
  radio: number,
): string[][] {
  const libres = new Set(puntos.map((punto) => punto.clave));
  const grupos: string[][] = [];
  for (const semilla of puntos) {
    if (!libres.has(semilla.clave)) continue;
    const grupo = puntos
      .filter(
        (punto) =>
          libres.has(punto.clave) &&
          Math.hypot(punto.x - semilla.x, punto.y - semilla.y) < radio,
      )
      .map((punto) => punto.clave);
    for (const clave of grupo) libres.delete(clave);
    grupos.push(grupo);
  }
  return grupos;
}
