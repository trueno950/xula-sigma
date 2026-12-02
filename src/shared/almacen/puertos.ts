import type { TipoDeFoto } from "./imagen";

/**
 * Archivos privados del municipio: se guardan por clave y se leen por clave,
 * nunca por una URL publica. Quien los muestra los entrega desde una ruta
 * del servidor que ya resolvio la sesion y leyo la clave bajo RLS.
 */
export type AlmacenDeArchivos = {
  /** Devuelve la misma clave, para guardarla en la fila que la referencia. */
  guardar(clave: string, bytes: Uint8Array, tipo: TipoDeFoto): Promise<string>;
  /** @throws Si la clave no es del municipio o el objeto no esta. */
  leer(ayuntamientoId: string, clave: string): Promise<Uint8Array>;
};
