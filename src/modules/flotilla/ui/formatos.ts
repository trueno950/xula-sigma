const NUMERO = new Intl.NumberFormat("es-MX");

/** «12,480 km»: separador de miles de Mexico y la unidad pegada. */
export const kilometros = (km: number): string => `${NUMERO.format(km)} km`;
