/**
 * Categorias cerradas (regla 9): el motivo de un viaje no es texto libre,
 * porque un campo abierto termina guardando a quien se llevo y por que.
 */
export const TIPOS_DE_VEHICULO = [
  "AUTOMOVIL",
  "CAMIONETA",
  "CAMION",
  "AMBULANCIA",
  "MOTOCICLETA",
  "MAQUINARIA",
  "OTRO",
] as const;

export type TipoDeVehiculo = (typeof TIPOS_DE_VEHICULO)[number];

export const MOTIVOS_DE_VIAJE = [
  "SERVICIOS_PUBLICOS",
  "OBRA_PUBLICA",
  "COMISION_OFICIAL",
  "TRASLADO_DE_PERSONAL",
  "APOYO_A_LA_CIUDADANIA",
  "SEGURIDAD_PUBLICA",
  "MANTENIMIENTO_DE_UNIDAD",
  "OTRO",
] as const;

export type MotivoDeViaje = (typeof MOTIVOS_DE_VIAJE)[number];
