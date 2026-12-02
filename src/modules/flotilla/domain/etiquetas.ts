import type { MotivoDeViaje, TipoDeVehiculo } from "./catalogos";
import type { MomentoDeFoto } from "./fotos";

export const ETIQUETA_DE_TIPO_DE_VEHICULO: Record<TipoDeVehiculo, string> = {
  AUTOMOVIL: "Automóvil",
  CAMIONETA: "Camioneta",
  CAMION: "Camión",
  AMBULANCIA: "Ambulancia",
  MOTOCICLETA: "Motocicleta",
  MAQUINARIA: "Maquinaria",
  OTRO: "Otro",
};

export const ETIQUETA_DE_MOTIVO_DE_VIAJE: Record<MotivoDeViaje, string> = {
  SERVICIOS_PUBLICOS: "Servicios públicos",
  OBRA_PUBLICA: "Obra pública",
  COMISION_OFICIAL: "Comisión oficial",
  TRASLADO_DE_PERSONAL: "Traslado de personal",
  APOYO_A_LA_CIUDADANIA: "Apoyo a la ciudadanía",
  SEGURIDAD_PUBLICA: "Seguridad pública",
  MANTENIMIENTO_DE_UNIDAD: "Mantenimiento de la unidad",
  OTRO: "Otro",
};

export const ETIQUETA_DE_MOMENTO_DE_FOTO: Record<MomentoDeFoto, string> = {
  SALIDA: "Salida",
  REGRESO: "Regreso",
  ODOMETRO_DE_CARGA: "Odómetro",
  TICKET_DE_CARGA: "Ticket",
};
