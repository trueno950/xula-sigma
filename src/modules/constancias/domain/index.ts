export {
  DocumentoCanceladoError,
  DocumentosNoConfiguradosError,
  PlantillaDesconocidaError,
  SinResidenciaVigenteError,
  TitularDadoDeBajaError,
} from "./errores";
export {
  derivarEstadoDeConstancia,
  ESTADOS_DE_CONSTANCIA,
  type EstadoDeConstancia,
} from "./estadoDeConstancia";
export {
  ETIQUETA_CORTA_DE_TIPO_DE_DOCUMENTO,
  ETIQUETA_DE_ESTADO_DE_CONSTANCIA,
  ETIQUETA_DE_FIN_DE_BAJOS_RECURSOS,
  ETIQUETA_DE_MOTIVO_DE_CANCELACION,
  ETIQUETA_DE_MOTIVO_DE_REIMPRESION,
  ETIQUETA_DE_PARENTESCO,
  ETIQUETA_DE_TIPO_DE_DOCUMENTO,
} from "./etiquetas";
export { Folio } from "./folio";
export {
  type ConstanciaId,
  comoConstanciaId,
  comoReimpresionId,
  type ReimpresionId,
} from "./identificadores";
export {
  FINES_DE_BAJOS_RECURSOS,
  type FinDeBajosRecursos,
  MOTIVOS_DE_CANCELACION,
  MOTIVOS_DE_REIMPRESION,
  type MotivoDeCancelacion,
  type MotivoDeReimpresion,
  PARENTESCOS,
  type Parentesco,
} from "./motivos";
export type {
  CampoDeOrdenDeConstancias,
  DireccionDeOrden,
  OrdenDeConstancias,
} from "./ordenDeConstancias";
export { resolverPagina } from "./paginacion";
export {
  PREFIJOS,
  TIPOS_DE_DOCUMENTO,
  type TipoDeDocumento,
  VERSION_ACTUAL,
} from "./tipoDeDocumento";
export {
  type FilaDeValidacion,
  NO_VALIDO,
  proyectarValidacion,
  type ResultadoDeValidacion,
} from "./validacion";
