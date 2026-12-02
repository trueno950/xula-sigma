const NUMERO = new Intl.NumberFormat("es-MX");

/** «12,480 km»: separador de miles de Mexico y la unidad pegada. */
export const kilometros = (km: number): string => `${NUMERO.format(km)} km`;

const DECIMALES = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 2 });
const UN_DECIMAL = new Intl.NumberFormat("es-MX", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** «40.5 L». */
export const litrosCargados = (litros: number): string =>
  `${DECIMALES.format(litros)} L`;

/** «8.4 km/l»: un decimal basta para comparar una carga contra otra. */
export const kmPorLitro = (rendimiento: number): string =>
  `${UN_DECIMAL.format(rendimiento)} km/l`;
