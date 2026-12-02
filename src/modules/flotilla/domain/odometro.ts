/**
 * El odometro no retrocede: es la regla que vuelve comparable el kilometraje
 * contra el combustible el dia que ese control exista. Un viaje que sale con
 * menos km de los que el vehiculo ya tenia es un dato mal capturado o
 * inventado, y se rechaza antes de guardarlo.
 */
export class KmDeSalidaMenorError extends Error {
  constructor(readonly ultimoKm: number) {
    super("El km de salida es menor que el ultimo registrado del vehiculo.");
    this.name = "KmDeSalidaMenorError";
  }
}

export class KmDeLlegadaMenorError extends Error {
  constructor() {
    super("El km de llegada es menor que el de salida.");
    this.name = "KmDeLlegadaMenorError";
  }
}

export const ultimoKmConocido = ({
  odometroInicial,
  llegadas,
}: {
  odometroInicial: number;
  llegadas: readonly number[];
}): number => Math.max(odometroInicial, ...llegadas);

export function validarSalida({
  ultimoKm,
  kmSalida,
}: {
  ultimoKm: number;
  kmSalida: number;
}): void {
  if (kmSalida < ultimoKm) throw new KmDeSalidaMenorError(ultimoKm);
}

export function validarRegreso({
  kmSalida,
  kmLlegada,
}: {
  kmSalida: number;
  kmLlegada: number;
}): void {
  if (kmLlegada < kmSalida) throw new KmDeLlegadaMenorError();
}

export const kmRecorridos = ({
  kmSalida,
  kmLlegada,
}: {
  kmSalida: number;
  kmLlegada: number | null;
}): number | null => (kmLlegada === null ? null : kmLlegada - kmSalida);
