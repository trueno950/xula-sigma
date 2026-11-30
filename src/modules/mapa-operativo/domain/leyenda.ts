import { colorDeEstado } from "./coloresDeEstado";
import { etiquetaDeFiltro } from "./etiquetasDeFiltro";
import { type ClaveDeIcono, iconoDe } from "./iconos";
import type { RecursoDeMapa } from "./recursoDeMapa";
import {
  ESTADOS_DE_INTERVENCION_PARA_FILTRO,
  ESTADOS_DE_REPORTE_PARA_FILTRO,
} from "./vocabularios";

export type EntradaDeTipo = {
  recurso: RecursoDeMapa;
  tipo: string;
  etiqueta: string;
  icono: ClaveDeIcono;
  conteo: number;
};

export type EntradaDeEstado = {
  estado: string;
  etiqueta: string;
  color: string;
  conteo: number;
};

export type LeyendaDelMapa = {
  tipos: readonly EntradaDeTipo[];
  estados: readonly EntradaDeEstado[];
  /** Reportes que pasaron el umbral de atraso del municipio (S1). */
  atrasados: number;
  /**
   * Los hechos que la leyenda resume (S3): la cabecera plegable lo muestra y
   * es el mismo total que la fila de resumen, contado sobre los hechos y no
   * sobre los pines.
   */
  total: number;
};

export type HechoContable = {
  recurso: RecursoDeMapa;
  tipo: string;
  estado: string;
  /**
   * Los dias de atraso del hecho, si los tiene. Opcional para los dobles de
   * prueba que solo cuentan tipos y estados: ausente es "no esta atrasado".
   */
  diasDeAtraso?: number | null;
};

/**
 * El orden de «Por estado»: por avance, y en cada avance el estado del
 * reporte junto al de la intervencion, que comparten color
 * (`coloresDeEstado.ts`). Los dos vocabularios van en el mismo orden de
 * avance, asi que se intercalan posicion por posicion.
 */
const ORDEN_DE_ESTADO: readonly string[] =
  ESTADOS_DE_REPORTE_PARA_FILTRO.flatMap((estado, indice) => [
    estado,
    ESTADOS_DE_INTERVENCION_PARA_FILTRO[indice] ?? estado,
  ]);

/** Un estado que el mapa no conoce va al final, despues de los conocidos. */
const posicionDeEstado = (estado: string): number => {
  const posicion = ORDEN_DE_ESTADO.indexOf(estado);
  return posicion === -1 ? ORDEN_DE_ESTADO.length : posicion;
};

const ORDEN_DE_RECURSO: Readonly<Record<RecursoDeMapa, number>> = {
  REPORTE: 0,
  INTERVENCION: 1,
};

/**
 * La leyenda es un conteo de los hechos que pasaron el filtro, no de los
 * pines: un marcador agrupado cuenta cada hecho que lleva adentro. El mismo
 * tipo en reporte y en intervencion son dos renglones, porque `BACHE`
 * significa cosas distintas segun quien lo registre.
 *
 * `atrasados` es el conteo de S1 y va aparte de los dos anteriores: no es un
 * tipo ni un estado, es la senal de que el municipio se esta pasando de su
 * propio umbral, y por eso tiene su renglon en la leyenda.
 */
export function construirLeyenda(
  hechos: readonly HechoContable[],
): LeyendaDelMapa {
  const tipos = new Map<string, EntradaDeTipo>();
  const estados = new Map<string, EntradaDeEstado>();
  for (const hecho of hechos) {
    const clave = `${hecho.recurso}:${hecho.tipo}`;
    const deTipo = tipos.get(clave);
    if (deTipo) deTipo.conteo += 1;
    else
      tipos.set(clave, {
        recurso: hecho.recurso,
        tipo: hecho.tipo,
        etiqueta: etiquetaDeFiltro(hecho.tipo),
        icono: iconoDe(hecho.tipo),
        conteo: 1,
      });
    const deEstado = estados.get(hecho.estado);
    if (deEstado) deEstado.conteo += 1;
    else
      estados.set(hecho.estado, {
        estado: hecho.estado,
        etiqueta: etiquetaDeFiltro(hecho.estado),
        color: colorDeEstado(hecho.estado),
        conteo: 1,
      });
  }
  return {
    // `sort` es estable: dentro de un recurso, los tipos quedan en el orden en
    // que aparecieron.
    tipos: [...tipos.values()].sort(
      (a, b) => ORDEN_DE_RECURSO[a.recurso] - ORDEN_DE_RECURSO[b.recurso],
    ),
    estados: [...estados.values()].sort(
      (a, b) => posicionDeEstado(a.estado) - posicionDeEstado(b.estado),
    ),
    atrasados: hechos.filter((hecho) => (hecho.diasDeAtraso ?? null) !== null)
      .length,
    total: hechos.length,
  };
}
