import type { ClaveDeIcono } from "./iconos";
import type { LeyendaDelMapa } from "./leyenda";
import type { PorcionDeEstado } from "./porciones";
import type { TerritorioSinUbicar } from "./sinUbicar";

export type RazonDeCoberturaFaltante = "SIN_CALLE" | "CALLE_SIN_PUNTO";

export type PuntoDeMapa = { latitud: number; longitud: number };

declare const marcaDeReporte: unique symbol;
export type IdDeReporteEnMapa = string & {
  readonly [marcaDeReporte]: "ReporteEnMapa";
};
declare const marcaDeIntervencion: unique symbol;
export type IdDeIntervencionEnMapa = string & {
  readonly [marcaDeIntervencion]: "IntervencionEnMapa";
};

export const comoIdDeReporteEnMapa = (id: string): IdDeReporteEnMapa =>
  id as IdDeReporteEnMapa;
export const comoIdDeIntervencionEnMapa = (
  id: string,
): IdDeIntervencionEnMapa => id as IdDeIntervencionEnMapa;

type DatosDeHechoEnMarcador = {
  /** El folio del reporte, o el tipo legible de la intervencion. */
  etiqueta: string;
  href: string;
  tipo: string;
  etiquetaDeTipo: string;
  /** El codigo del estado, con el que la UI elige el tono de la insignia. */
  estado: string;
  etiquetaDeEstado: string;
  icono: ClaveDeIcono;
  /** El color lo decidio el servidor; ver `coloresDeEstado.ts`. */
  color: string;
  /**
   * Los dias que el reporte lleva sin atenderse (S1), o `null` si esta al
   * dia, ya se atendio, o el hecho es una intervencion. Es lo que marca el
   * pin y lo que dice su ventana.
   */
  diasDeAtraso: number | null;
  /**
   * La fecha del hecho en fecha civil (`YYYY-MM-DD`, S4): el registro de un
   * reporte o la fecha de ocurrencia de una intervencion. La ventana del pin
   * la muestra tal cual; el formato lo pone la UI con `shared/lib/fecha`.
   * Cadena vacia es «no hay fecha que mostrar», y entonces no se pinta.
   */
  fechaCivil: string;
};

/**
 * Discriminado por `recurso`, con un tipo de id distinto por variante
 * (marca local, no importada de `reportes`/`intervenciones` -antipatron
 * 8-): armar un hecho o una entrada de cobertura con el `recurso` equivocado
 * para su `id` es un error de tipos, no algo que solo un test detecte.
 *
 * Lleva los dias de atraso y no la fecha de registro: lo que el pin necesita
 * decir es "lleva N dias sin atenderse", y esa cuenta la resolvio el
 * adaptador con el umbral del municipio y la fecha civil de hoy.
 */
export type HechoEnMarcador =
  | ({ recurso: "REPORTE"; id: IdDeReporteEnMapa } & DatosDeHechoEnMarcador)
  | ({
      recurso: "INTERVENCION";
      id: IdDeIntervencionEnMapa;
    } & DatosDeHechoEnMarcador);

/**
 * Un pin del mapa. Los hechos que comparten calle comparten punto, asi que
 * van juntos en `hechos` y el pin los cuenta en vez de taparse entre si. El
 * `color` del pin es el del estado predominante y `porciones` dice todos; el
 * `icono` es el del tipo, o `VARIOS` si hay mas de uno (S7). Cada hecho
 * conserva los suyos adentro.
 */
export type MarcadorDeMapa = {
  /** La calle que agrupa el pin. */
  clave: string;
  punto: PuntoDeMapa;
  hechos: readonly HechoEnMarcador[];
  icono: ClaveDeIcono;
  color: string;
  /** El aro del pin (S5): una porcion por estado, en orden de aparicion. */
  porciones: readonly PorcionDeEstado[];
  /**
   * El numero de orden de su fila en el panel, desde 1 (L3). Lo lleva la
   * insignia del pin: es lo que liga el marcador con su fila, y por eso se
   * asigna una sola vez en el agregado y no en cada lado de la pantalla.
   */
  orden: number;
  /** El nombre de la calle, que la fila del panel declara. */
  calleNombre: string;
  /**
   * La raiz del arbol territorial a la que pertenece la calle, o `null` si no
   * se pudo resolver. La fila lo omite antes que inventar un territorio.
   */
  territorioNombre: string | null;
  historiaHref?: string;
};

/**
 * Los limites de la vista: la caja de las calles ubicadas del territorio
 * elegido, calculada en el servidor. `null` es "ese territorio no tiene
 * calles ubicadas", y entonces el mapa vuelve a la caja de Yucatan y lo
 * avisa; nunca se inventa un centro.
 */
export type CajaDeMapa = {
  readonly sur: number;
  readonly oeste: number;
  readonly norte: number;
  readonly este: number;
};

/** Una opcion del selector `?lugar=`: una raiz del arbol territorial. */
export type TerritorioDeMapa = {
  readonly id: string;
  readonly nombre: string;
};

export type CoberturaFaltante =
  | {
      recurso: "REPORTE";
      id: IdDeReporteEnMapa;
      etiqueta: string;
      href: string;
      razon: RazonDeCoberturaFaltante;
      calle: string | null;
    }
  | {
      recurso: "INTERVENCION";
      id: IdDeIntervencionEnMapa;
      etiqueta: string;
      href: string;
      razon: RazonDeCoberturaFaltante;
      calle: string | null;
    };

export type MapaOperativoAgregado = {
  estado: "VACIO" | "CON_DATOS";
  /** La cabecera y cada comisaria del municipio, para el selector. */
  territorios: readonly TerritorioDeMapa[];
  /** La raiz elegida, ya resuelta; `null` es «todo el municipio». */
  territorioElegido: TerritorioDeMapa | null;
  caja: CajaDeMapa | null;
  marcadores: readonly MarcadorDeMapa[];
  cobertura: readonly CoberturaFaltante[];
  conteos: { reportes: number; intervenciones: number; total: number };
  leyenda: LeyendaDelMapa;
  /** S3: las calles sin punto, por territorio; vacio si no falta ninguna. */
  sinUbicar: readonly TerritorioSinUbicar[];
};
