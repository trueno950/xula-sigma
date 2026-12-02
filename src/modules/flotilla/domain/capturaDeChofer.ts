import type { MomentoDeFoto } from "./fotos";

/** El PIN no corresponde a ese chofer, o el chofer no puede capturar. */
export class PinIncorrectoError extends Error {
  constructor() {
    super("PIN incorrecto");
    this.name = "PinIncorrectoError";
  }
}

/** En la captura del chofer la foto es obligatoria (S1 de `captura-de-chofer`). */
export class FotoFaltanteError extends Error {
  constructor(readonly momento: MomentoDeFoto) {
    super(`Falta la foto: ${momento}`);
    this.name = "FotoFaltanteError";
  }
}

/** La unidad no tiene un viaje abierto al que registrarle el regreso. */
export class SinViajeAbiertoError extends Error {
  constructor() {
    super("La unidad no tiene viaje abierto");
    this.name = "SinViajeAbiertoError";
  }
}

const corto = (palabras: readonly string[], iniciales: number) =>
  [
    palabras[0],
    ...palabras
      .slice(1, 1 + iniciales)
      .map((palabra) => `${palabra.charAt(0).toLocaleUpperCase("es")}.`),
  ].join(" ");

/**
 * «Jorge C.» en vez del nombre completo: lo ve cualquiera que escanee el QR
 * de la unidad (S4). Si dos choferes quedan iguales, se agregan iniciales
 * hasta distinguirlos o hasta acabarse los apellidos.
 */
export function nombresCortos<T extends string>(
  choferes: readonly { id: T; nombre: string }[],
): { id: T; nombreCorto: string }[] {
  const palabras = choferes.map((c) => c.nombre.trim().split(/\s+/));
  const iniciales = palabras.map(() => 1);
  for (let ronda = 0; ronda < 8; ronda += 1) {
    const nombres = palabras.map((p, i) => corto(p, iniciales[i] as number));
    const repetidos = nombres.map(
      (nombre) => nombres.filter((otro) => otro === nombre).length > 1,
    );
    if (!repetidos.some(Boolean)) break;
    repetidos.forEach((repetido, i) => {
      if (repetido) iniciales[i] = (iniciales[i] as number) + 1;
    });
  }
  return choferes
    .map((c, i) => ({
      id: c.id,
      nombreCorto: corto(palabras[i] ?? [], iniciales[i] as number),
    }))
    .sort((a, b) => a.nombreCorto.localeCompare(b.nombreCorto, "es"));
}
