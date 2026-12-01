/**
 * Categorias cerradas de reimpresion y cancelacion. Sin `OTRO`: un motivo
 * de texto libre es exactamente el dato sensible sin proteger que
 * `CLAUDE.md` prohibe para categorias de este tipo.
 */
export const MOTIVOS_DE_REIMPRESION = [
  "EXTRAVIO",
  "DETERIORO",
  "EJEMPLAR_ADICIONAL",
] as const;

export type MotivoDeReimpresion = (typeof MOTIVOS_DE_REIMPRESION)[number];

export const MOTIVOS_DE_CANCELACION = [
  "ERROR_DE_CAPTURA",
  "DATOS_INCORRECTOS",
  "SOLICITUD_DEL_INTERESADO",
] as const;

export type MotivoDeCancelacion = (typeof MOTIVOS_DE_CANCELACION)[number];

/**
 * Para que se pide una constancia de bajos recursos (S5 de
 * `constancias-tipos`). Categoria cerrada por la regla 9: el motivo real de
 * una necesidad economica en texto libre es dato sensible. Sin montos: esto
 * no es un sistema de tesoreria.
 */
export const FINES_DE_BAJOS_RECURSOS = [
  "BECA_ESCOLAR",
  "APOYO_SOCIAL",
  "SERVICIOS_DE_SALUD",
  "TRAMITE_ESCOLAR",
  "FINES_LEGALES",
] as const;

export type FinDeBajosRecursos = (typeof FINES_DE_BAJOS_RECURSOS)[number];

/** Que es el dependiente del titular, en la constancia de dependencia. */
export const PARENTESCOS = [
  "HIJO",
  "CONYUGE",
  "CONCUBINO",
  "PADRE_O_MADRE",
  "NIETO",
  "HERMANO",
] as const;

export type Parentesco = (typeof PARENTESCOS)[number];
