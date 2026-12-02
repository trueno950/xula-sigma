export {
  MOTIVOS_DE_VIAJE,
  type MotivoDeViaje,
  TIPOS_DE_VEHICULO,
  type TipoDeVehiculo,
} from "./catalogos";
export {
  type CargaParaRendimiento,
  FolioDeCargaDuplicadoError,
  KmDeCargaMenorError,
  MINIMO_DE_ANTERIORES,
  promedio,
  type RendimientoDeCarga,
  rendimientoDeCargas,
  UMBRAL_BAJO_PROMEDIO,
  validarCarga,
} from "./combustible";
export {
  ChoferDeBajaError,
  NumeroEconomicoDuplicadoError,
  VehiculoDeBajaError,
  ViajeAbiertoError,
  ViajeCerradoError,
} from "./errores";
export {
  ETIQUETA_DE_MOTIVO_DE_VIAJE,
  ETIQUETA_DE_TIPO_DE_VEHICULO,
} from "./etiquetas";
export {
  type CargaId,
  type ChoferId,
  comoCargaId,
  comoChoferId,
  comoVehiculoId,
  comoViajeId,
  type VehiculoId,
  type ViajeId,
} from "./identificadores";
export { LIMITES } from "./limites";
export {
  KmDeLlegadaMenorError,
  KmDeSalidaMenorError,
  kmRecorridos,
  ultimoKmConocido,
  validarRegreso,
  validarSalida,
} from "./odometro";
