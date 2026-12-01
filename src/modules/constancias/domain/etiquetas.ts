import type { EstadoDeConstancia } from "./estadoDeConstancia";
import type {
  FinDeBajosRecursos,
  MotivoDeCancelacion,
  MotivoDeReimpresion,
  Parentesco,
} from "./motivos";
import type { TipoDeDocumento } from "./tipoDeDocumento";

/**
 * Como se lee cada catalogo cerrado de `constancias` ante una persona: un
 * `Record<Union, string>` por catalogo, para que un miembro nuevo sin
 * etiqueta no compile. Los codigos siguen siendo lo que se guarda y lo que
 * viaja en los formularios y la URL.
 */
export const ETIQUETA_DE_ESTADO_DE_CONSTANCIA: Record<
  EstadoDeConstancia,
  string
> = {
  VIGENTE: "Vigente",
  CANCELADA: "Cancelada",
};

export const ETIQUETA_DE_MOTIVO_DE_CANCELACION: Record<
  MotivoDeCancelacion,
  string
> = {
  ERROR_DE_CAPTURA: "Error de captura",
  DATOS_INCORRECTOS: "Datos incorrectos",
  SOLICITUD_DEL_INTERESADO: "Solicitud del interesado",
};

export const ETIQUETA_DE_MOTIVO_DE_REIMPRESION: Record<
  MotivoDeReimpresion,
  string
> = {
  EXTRAVIO: "Extravío",
  DETERIORO: "Deterioro",
  EJEMPLAR_ADICIONAL: "Ejemplar adicional",
};

export const ETIQUETA_DE_TIPO_DE_DOCUMENTO: Record<TipoDeDocumento, string> = {
  VECINDAD: "Constancia de vecindad",
  RESIDENCIA: "Constancia de residencia",
  ORIGEN: "Constancia de origen",
  BAJOS_RECURSOS: "Constancia de bajos recursos",
  DEPENDENCIA_ECONOMICA: "Constancia de dependencia económica",
};

/**
 * El tipo sin «Constancia de», donde el contexto ya lo dice: la columna del
 * listado y el selector de la emision.
 */
export const ETIQUETA_CORTA_DE_TIPO_DE_DOCUMENTO: Record<
  TipoDeDocumento,
  string
> = {
  VECINDAD: "Vecindad",
  RESIDENCIA: "Residencia",
  ORIGEN: "Origen",
  BAJOS_RECURSOS: "Bajos recursos",
  DEPENDENCIA_ECONOMICA: "Dependencia económica",
};

/** Como se lee en el selector; el documento usa `REDACCION_DE_FIN`. */
export const ETIQUETA_DE_FIN_DE_BAJOS_RECURSOS: Record<
  FinDeBajosRecursos,
  string
> = {
  BECA_ESCOLAR: "Beca escolar",
  APOYO_SOCIAL: "Programa de apoyo social",
  SERVICIOS_DE_SALUD: "Servicios de salud",
  TRAMITE_ESCOLAR: "Trámite escolar",
  FINES_LEGALES: "Los fines legales que convengan",
};

/** Lo que el dependiente es del titular: «hijo(a)», «cónyuge». */
export const ETIQUETA_DE_PARENTESCO: Record<Parentesco, string> = {
  HIJO: "hijo(a)",
  CONYUGE: "cónyuge",
  CONCUBINO: "concubino(a)",
  PADRE_O_MADRE: "padre o madre",
  NIETO: "nieto(a)",
  HERMANO: "hermano(a)",
};
