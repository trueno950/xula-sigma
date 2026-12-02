import { RitmoExcedidoError } from "@/shared/auth/ritmo";
import { NoAutorizadoError, NoEncontradoError } from "@/shared/lib/errores";
import { datosSegurosDeError } from "@/shared/lib/registroDeError";
import {
  ChoferDeBajaError,
  FolioDeCargaDuplicadoError,
  FotoFaltanteError,
  FotoInvalidaError,
  FotoNoGuardadaError,
  KmDeCargaMenorError,
  KmDeLlegadaMenorError,
  KmDeSalidaMenorError,
  NumeroEconomicoDuplicadoError,
  PinIncorrectoError,
  PinInvalidoError,
  SinViajeAbiertoError,
  VehiculoDeBajaError,
  ViajeAbiertoError,
  ViajeCerradoError,
} from "../domain";

/**
 * Lo que las pantallas de `flotilla` le dicen a la operadora. La URL lleva
 * el **codigo** y la pantalla pone la oracion: un `?error=` que no esta en
 * el catalogo no se pinta, y ninguna oracion es el texto de una excepcion.
 */
const ERRORES = {
  "sin-permiso": "Su rol no tiene permiso para esta acción.",
  "no-encontrado": "No se encontró el registro. Puede que ya no esté activo.",
  "datos-invalidos": "Revise los datos marcados e intente de nuevo.",
  "sin-confirmar": "Para dar de baja, marque la casilla de confirmación.",
  "numero-duplicado":
    "Ya hay un vehículo activo con ese número económico. Use otro.",
  "en-viaje":
    "El vehículo tiene un viaje sin regreso. Registre primero el regreso.",
  "vehiculo-de-baja": "El vehículo está dado de baja.",
  "chofer-de-baja": "El chofer está dado de baja.",
  "km-de-salida-menor":
    "El kilometraje de salida es menor que el último registrado del vehículo.",
  "km-de-llegada-menor": "El kilometraje de llegada es menor que el de salida.",
  "viaje-cerrado": "Ese viaje ya tiene registrado su regreso.",
  "km-de-carga-menor":
    "El kilometraje de la carga es menor que el último registrado del vehículo.",
  "folio-duplicado":
    "Ese folio ya está registrado en otra carga de la unidad. Revise el vale o el ticket.",
  "foto-muy-pesada": "La foto pesa más de 8 MB. Tómela de nuevo o elija otra.",
  "foto-no-es-imagen": "La foto tiene que ser JPG o PNG.",
  "foto-no-guardada":
    "No se pudo guardar la foto y no se registró nada. Intente de nuevo.",
  "anular-sin-confirmar":
    "Para anular la carga, marque la casilla de confirmación.",
  "pin-invalido": "El PIN tiene que ser de 4 números.",
  "pin-facil":
    "Ese PIN es muy fácil de adivinar. Evite números iguales o seguidos, como 1111 o 1234.",
  "sin-chofer": "Toque su nombre antes de guardar.",
  "pin-incorrecto": "El PIN no coincide. Revíselo e intente de nuevo.",
  "demasiados-intentos":
    "Demasiados intentos con un PIN equivocado. Espere 15 minutos o pida ayuda en el palacio.",
  "falta-foto":
    "Falta la foto del tablero. Tómela para que se lea el kilometraje.",
  "falta-foto-ticket": "Falta la foto del ticket o vale de la carga.",
  "sin-viaje-abierto":
    "Esta unidad no tiene una salida registrada sin regreso.",
  generico: "No se pudo guardar. Intente de nuevo.",
} as const;

const CONFIRMACIONES = {
  "vehiculo-registrado": "Vehículo registrado.",
  "vehiculo-dado-de-baja": "Vehículo dado de baja.",
  "chofer-registrado": "Chofer registrado.",
  "vehiculo-corregido": "Datos del vehículo corregidos.",
  "chofer-corregido": "Datos del chofer corregidos.",
  "chofer-dado-de-baja": "Chofer dado de baja.",
  "pin-asignado": "PIN asignado. Dígaselo al chofer en persona.",
  "salida-registrada": "Salida registrada.",
  "regreso-registrado": "Regreso registrado.",
  "carga-registrada": "Carga de combustible registrada.",
  "carga-anulada":
    "Carga anulada. Ya no cuenta para el kilometraje ni el rendimiento.",
} as const;

export type CodigoDeError = keyof typeof ERRORES;
export type CodigoDeConfirmacion = keyof typeof CONFIRMACIONES;

const CODIGO_POR_ERROR: readonly [
  new (...args: never[]) => Error,
  CodigoDeError,
][] = [
  [NoAutorizadoError, "sin-permiso"],
  [NoEncontradoError, "no-encontrado"],
  [NumeroEconomicoDuplicadoError, "numero-duplicado"],
  [ViajeAbiertoError, "en-viaje"],
  [VehiculoDeBajaError, "vehiculo-de-baja"],
  [ChoferDeBajaError, "chofer-de-baja"],
  [KmDeSalidaMenorError, "km-de-salida-menor"],
  [KmDeLlegadaMenorError, "km-de-llegada-menor"],
  [ViajeCerradoError, "viaje-cerrado"],
  [KmDeCargaMenorError, "km-de-carga-menor"],
  [FolioDeCargaDuplicadoError, "folio-duplicado"],
  [FotoNoGuardadaError, "foto-no-guardada"],
  [PinIncorrectoError, "pin-incorrecto"],
  [SinViajeAbiertoError, "sin-viaje-abierto"],
];

export function codigoDeError(error: unknown): CodigoDeError {
  if (error instanceof FotoInvalidaError) {
    return error.motivo === "DEMASIADO_GRANDE"
      ? "foto-muy-pesada"
      : "foto-no-es-imagen";
  }
  if (error instanceof FotoFaltanteError) {
    return error.momento === "TICKET_DE_CARGA"
      ? "falta-foto-ticket"
      : "falta-foto";
  }
  if (error instanceof RitmoExcedidoError) return "demasiados-intentos";
  if (error instanceof PinInvalidoError) {
    return error.motivo === "TRIVIAL" ? "pin-facil" : "pin-invalido";
  }
  const conocido = CODIGO_POR_ERROR.find(([clase]) => error instanceof clase);
  if (conocido) return conocido[1];

  console.error("[flotilla] escritura fallo", datosSegurosDeError(error));
  return "generico";
}

const esClaveDe = <T extends object>(
  catalogo: T,
  clave: string | undefined,
): clave is Extract<keyof T, string> =>
  clave !== undefined && Object.hasOwn(catalogo, clave);

export const mensajeDeError = (codigo: string | undefined): string | null =>
  esClaveDe(ERRORES, codigo) ? ERRORES[codigo] : null;

export const mensajeDeConfirmacion = (
  codigo: string | undefined,
): string | null =>
  esClaveDe(CONFIRMACIONES, codigo) ? CONFIRMACIONES[codigo] : null;
