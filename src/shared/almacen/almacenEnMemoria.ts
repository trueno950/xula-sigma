import { esClaveDelTenant } from "./claveDeArchivo";
import type { TipoDeFoto } from "./imagen";
import type { AlmacenDeArchivos } from "./puertos";

export type AlmacenEnMemoria = AlmacenDeArchivos & {
  guardados: Map<string, { bytes: Uint8Array; tipo: TipoDeFoto }>;
  /** Hace que la proxima llamada a `guardar` lance. */
  fallarEnGuardar(): void;
};

/**
 * El doble de `AlmacenDeArchivos`: un `Map` en memoria con la misma frontera
 * entre municipios que R2. Lo usan los tests y, con
 * `XULA_ALMACEN_EN_MEMORIA=1`, el servidor del E2E y el de desarrollo, que no
 * tienen credenciales de R2.
 */
export function crearAlmacenEnMemoria(): AlmacenEnMemoria {
  const guardados: AlmacenEnMemoria["guardados"] = new Map();
  let debeFallar = false;

  return {
    guardados,
    fallarEnGuardar: () => {
      debeFallar = true;
    },
    async guardar(clave, bytes, tipo) {
      if (debeFallar) {
        debeFallar = false;
        throw new Error("fallo forzado de guardar, para pruebas");
      }
      guardados.set(clave, { bytes, tipo });
      return clave;
    },
    async leer(ayuntamientoId, clave) {
      const guardado = guardados.get(clave);
      if (!esClaveDelTenant(ayuntamientoId, clave) || !guardado) {
        throw new Error("El archivo no esta en el almacen.");
      }
      return guardado.bytes;
    },
  };
}
