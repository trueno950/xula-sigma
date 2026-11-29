import {
  colorVerificado,
  type MarcadorDeMapa,
  porcionesDeEstado,
} from "../domain";
import { diasDeAtrasoDe, fondoDeAro } from "./htmlDeMarcador";

/**
 * La burbuja de S9: varias calles que a este zoom se taparian. Lleva el total
 * de hechos al centro, el mismo aro repartido por estado que el pin (S5) y el
 * mismo aro rojo de atraso (S1), para que alejar el mapa no esconda ni un
 * estado ni un atraso. Tinta y no un color de estado: no es un hecho.
 */
const ARO =
  "display:flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:9999px";
const CENTRO =
  "display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:9999px;background:#111827;color:#fff;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.45);font:700 13px/1 system-ui,sans-serif";
const ARO_DE_ATRASO = ";box-shadow:0 0 0 3px #b91c1c";

export const TAMANO_DE_BURBUJA = 44;

const hechosDe = (marcadores: readonly MarcadorDeMapa[]) =>
  marcadores.flatMap((marcador) => marcador.hechos);

const estaAtrasada = (marcadores: readonly MarcadorDeMapa[]) =>
  marcadores.some((marcador) => diasDeAtrasoDe(marcador) !== null);

export function htmlDeBurbuja(marcadores: readonly MarcadorDeMapa[]): string {
  const hechos = hechosDe(marcadores);
  const porciones = porcionesDeEstado(hechos.map((hecho) => hecho.color));
  const atrasada = estaAtrasada(marcadores);
  const [unica] = porciones;
  const fondo =
    porciones.length === 1 && unica
      ? colorVerificado(unica.color)
      : fondoDeAro(porciones);
  const aro = `${ARO};background:${fondo}${atrasada ? ARO_DE_ATRASO : ""}`;
  const marca = atrasada ? ' data-atrasado="1"' : "";
  return `<span data-burbuja="${marcadores.length}" data-hechos="${hechos.length}"${marca} style="${aro}"><span style="${CENTRO}">${hechos.length}</span></span>`;
}

/** El titulo del marcador, que el lector de pantalla anuncia. */
export function tituloDeBurbuja(marcadores: readonly MarcadorDeMapa[]): string {
  const hechos = hechosDe(marcadores).length;
  return `${marcadores.length} calles · ${hechos} ${hechos === 1 ? "hecho" : "hechos"}`;
}
