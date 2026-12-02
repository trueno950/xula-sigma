import type { DatosDeFiltrosDeCargas as FiltrosDeCargas } from "@/modules/flotilla";
import { filtrosDeViajesDe } from "../parametros";

/**
 * `?vehiculoId=&desde=&hasta=` con las mismas reglas que el historial de
 * viajes: un valor invalido se lee como si no viniera y un rango al reves
 * se endereza.
 */
export function filtrosDeCargasDe(
  parametros: Record<string, unknown>,
): FiltrosDeCargas {
  const { vehiculoId, desde, hasta } = filtrosDeViajesDe(parametros);
  return {
    ...(vehiculoId ? { vehiculoId } : {}),
    ...(desde ? { desde } : {}),
    ...(hasta ? { hasta } : {}),
  };
}
