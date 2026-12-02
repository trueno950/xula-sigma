import {
  type AlmacenEnMemoria,
  crearAlmacenEnMemoria,
} from "./almacenEnMemoria";
import { almacenR2Privado } from "./almacenR2Privado";
import type { AlmacenDeArchivos } from "./puertos";

/**
 * El almacen en memoria cuelga de `globalThis` y no del modulo: Next puede
 * cargar este archivo en mas de un bundle del mismo proceso (la pagina y el
 * Route Handler), y cada uno tendria su propio `Map` vacio.
 */
const global = globalThis as { almacenDeArchivosEnMemoria?: AlmacenEnMemoria };

/**
 * R2, salvo con `XULA_ALMACEN_EN_MEMORIA=1`: el E2E y el desarrollo local no
 * tienen credenciales de R2. En memoria, las fotos se pierden al reiniciar el
 * servidor; por eso la variable no va en ningun despliegue.
 */
export function almacenDeArchivos(): AlmacenDeArchivos {
  if (process.env.XULA_ALMACEN_EN_MEMORIA !== "1") return almacenR2Privado;
  global.almacenDeArchivosEnMemoria ??= crearAlmacenEnMemoria();
  return global.almacenDeArchivosEnMemoria;
}
