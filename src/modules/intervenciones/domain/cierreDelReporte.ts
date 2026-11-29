import { type EstadoDeIntervencion, esTerminal } from "./estado";

/**
 * S1 y S2 de `reportes-y-obras-coherentes`: el reporte se resuelve cuando ya
 * no le queda ninguna obra abierta y al menos una se termino. Si todas se
 * cancelaron, el reporte sigue abierto: si el problema se atendio o no lo
 * decide la operadora, no la ultima cancelacion.
 */
export const reporteQuedaResuelto = (
  estadosDeSusObras: readonly EstadoDeIntervencion[],
): boolean =>
  estadosDeSusObras.every(esTerminal) &&
  estadosDeSusObras.includes("FINALIZADA");
