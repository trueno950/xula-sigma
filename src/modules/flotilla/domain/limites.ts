/**
 * Los largos que aceptan los campos de texto. Los usan el esquema Zod del
 * borde y los CHECK de la migracion 0029: si cambian, cambian los dos.
 */
export const LIMITES = {
  numeroEconomico: { min: 1, max: 20 },
  placas: { min: 1, max: 12 },
  descripcion: { min: 2, max: 80 },
  nombreDeChofer: { min: 2, max: 120 },
  destino: { min: 2, max: 120 },
  /** Un odometro de seis cifras; mas es un error de dedo. */
  km: { min: 0, max: 9_999_999 },
} as const;
