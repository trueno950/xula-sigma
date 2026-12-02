/**
 * El control de combustible compara lo que la unidad recorrio contra lo que
 * cargo. Se asume tanque lleno en cada carga: los litros de una carga
 * reponen lo consumido desde la anterior, asi que el rendimiento de esa
 * carga es lo recorrido entre las dos dividido entre sus litros.
 */

/** Por debajo de esta fraccion del promedio de la unidad, la carga se marca. */
export const UMBRAL_BAJO_PROMEDIO = 0.75;
/** Sin al menos estas cargas anteriores con rendimiento, no hay promedio. */
export const MINIMO_DE_ANTERIORES = 3;

/** El odometro no retrocede: tampoco entre una carga y la siguiente. */
export class KmDeCargaMenorError extends Error {
  constructor(readonly ultimoKm: number) {
    super("El km de la carga es menor que el ultimo registrado del vehiculo.");
    this.name = "KmDeCargaMenorError";
  }
}

/** El mismo vale o ticket no se carga dos veces en la misma unidad. */
export class FolioDeCargaDuplicadoError extends Error {
  constructor() {
    super("Ese folio ya esta registrado en otra carga de la unidad.");
    this.name = "FolioDeCargaDuplicadoError";
  }
}

export function validarCarga({
  ultimoKm,
  km,
}: {
  ultimoKm: number;
  km: number;
}): void {
  if (km < ultimoKm) throw new KmDeCargaMenorError(ultimoKm);
}

export type CargaParaRendimiento = { km: number; litros: number };
export type RendimientoDeCarga = {
  /** Km por litro; `null` en la primera carga de la unidad. */
  rendimiento: number | null;
  bajoPromedio: boolean;
};

export const promedio = (valores: readonly number[]) =>
  valores.reduce((suma, valor) => suma + valor, 0) / valores.length;

/** Las cargas de una sola unidad, de la mas vieja a la mas nueva. */
export function rendimientoDeCargas(
  cargas: readonly CargaParaRendimiento[],
): RendimientoDeCarga[] {
  const anteriores: number[] = [];
  return cargas.map((carga, indice) => {
    const previa = cargas[indice - 1];
    if (!previa) return { rendimiento: null, bajoPromedio: false };

    const rendimiento = (carga.km - previa.km) / carga.litros;
    const bajoPromedio =
      anteriores.length >= MINIMO_DE_ANTERIORES &&
      rendimiento < promedio(anteriores) * UMBRAL_BAJO_PROMEDIO;
    anteriores.push(rendimiento);
    return { rendimiento, bajoPromedio };
  });
}
