/**
 * El PIN con el que un chofer captura desde el celular de la unidad
 * (`odd/tasks/captura-de-chofer.md`, S4). Cuatro digitos porque es lo que una
 * persona que casi no usa tecnologia recuerda; lo que lo vuelve suficiente es
 * el limite de intentos por chofer, no su largo.
 */
export const LARGO_DE_PIN = 4;

export type MotivoDePinInvalido = "FORMATO" | "TRIVIAL";

export class PinInvalidoError extends Error {
  constructor(readonly motivo: MotivoDePinInvalido) {
    super(`PIN invalido: ${motivo}`);
    this.name = "PinInvalidoError";
  }
}

/** Todos iguales, o una serie que sube o baja de uno en uno. */
const esTrivial = (digitos: readonly number[]): boolean => {
  const pasos = digitos.slice(1).map((d, i) => d - (digitos[i] as number));
  const primero = pasos[0];
  return (
    (primero === 0 || primero === 1 || primero === -1) &&
    pasos.every((paso) => paso === primero)
  );
};

/** Devuelve el PIN limpio o lanza `PinInvalidoError`. */
export function validarPin(pin: string): string {
  const limpio = pin.trim();
  if (!new RegExp(`^[0-9]{${LARGO_DE_PIN}}$`).test(limpio)) {
    throw new PinInvalidoError("FORMATO");
  }
  if (esTrivial([...limpio].map(Number))) throw new PinInvalidoError("TRIVIAL");
  return limpio;
}
