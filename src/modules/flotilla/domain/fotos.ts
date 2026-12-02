/**
 * La lectura del odometro de cada momento, y el ticket de la carga. Cada
 * momento admite una foto: la salida y el regreso de un viaje, y el
 * odometro y el ticket de una carga.
 */
export const MOMENTOS_DE_FOTO = [
  "SALIDA",
  "REGRESO",
  "ODOMETRO_DE_CARGA",
  "TICKET_DE_CARGA",
] as const;
export type MomentoDeFoto = (typeof MOMENTOS_DE_FOTO)[number];

export const MOMENTOS_DE_VIAJE: readonly MomentoDeFoto[] = [
  "SALIDA",
  "REGRESO",
];

export type MotivoDeFotoInvalida =
  | "VACIA"
  | "DEMASIADO_GRANDE"
  | "NO_ES_IMAGEN";

export class FotoInvalidaError extends Error {
  constructor(readonly motivo: MotivoDeFotoInvalida) {
    super(`La foto no se acepta: ${motivo}.`);
    this.name = "FotoInvalidaError";
  }
}

/** El almacen no guardo la foto: no se guarda nada de la captura. */
export class FotoNoGuardadaError extends Error {
  constructor(options?: ErrorOptions) {
    super("No se pudo guardar la foto en el almacen.", options);
    this.name = "FotoNoGuardadaError";
  }
}
