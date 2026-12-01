import { fechaCivilCorta } from "@/shared/lib/fecha";
import { svgDeTipo } from "@/shared/ui/iconosDeTipo";
import {
  colorVerificado,
  type HechoEnMarcador,
  type MarcadorDeMapa,
  type PorcionDeEstado,
} from "../domain";
import { escapar } from "./escaparHtml";

/**
 * El pin: el mismo objeto para un hecho solo y para varios. El color y el
 * icono vienen resueltos desde el servidor en el marcador; aca solo se
 * escriben. Estilos en linea y no clases porque esta cadena se arma en
 * tiempo de ejecucion y el generador de CSS nunca la veria.
 *
 * Son dos capas: el aro de 36 px (S5), transparente con un solo estado, y el
 * circulo de 30 px con el color predominante y el icono. Con un solo estado
 * el pin se ve como antes de que existiera el aro.
 */
const ARO =
  "display:flex;align-items:center;justify-content:center;position:relative;width:36px;height:36px;border-radius:9999px";
const PIN =
  "display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9999px;color:#fff;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.45)";
/**
 * La insignia del pin: el numero de orden de su fila en el panel (L3). Es la
 * liga entre las dos vistas, y dos numeros distintos para la misma calle se
 * desincronizan sin que nada falle. Va en tinta, arriba a la derecha.
 */
const ORDEN =
  "position:absolute;top:-4px;right:-6px;min-width:18px;height:18px;padding:0 3px;border-radius:9999px;background:#111827;color:#fff;font:600 11px/18px system-ui,sans-serif;text-align:center";
/**
 * S6: el total de hechos, abajo a la izquierda y en blanco, para que no se
 * confunda con el orden. Solo con mas de un hecho: un pin de un hecho ya dice
 * cuantos hay.
 */
const CONTEO =
  "position:absolute;bottom:-4px;left:-6px;min-width:18px;height:18px;padding:0 3px;border-radius:9999px;background:#fff;color:#111827;border:1px solid #111827;font:600 11px/16px system-ui,sans-serif;text-align:center";
/** S8: la calle tiene reportes y obras a la vez; el dibujo es el de obra. */
const MIXTO =
  "position:absolute;bottom:-4px;right:-6px;display:flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:9999px;background:#fff;color:#111827;border:1px solid #111827";
/**
 * El aro del atraso (S1): el pin de una calle con algun reporte pasado del
 * umbral del municipio. Va como `box-shadow` sobre el aro y no como otra capa:
 * dice lo unico que el color no puede decir -que ese hecho lleva demasiado
 * tiempo ahi-.
 */
const ARO_DE_ATRASO = ";box-shadow:0 0 0 3px #b91c1c";

export const diasDeAtrasoDe = (marcador: MarcadorDeMapa): number | null =>
  marcador.hechos.reduce<number | null>(
    (mayor, hecho) =>
      hecho.diasDeAtraso === null
        ? mayor
        : Math.max(mayor ?? 0, hecho.diasDeAtraso),
    null,
  );

const porcentaje = (valor: number) => Number((valor * 100).toFixed(2));

/**
 * El fondo del aro: un `conic-gradient` con una porcion por estado, del
 * tamano de cuantos hechos lo llevan. Cada color pasa por `colorVerificado`
 * porque esta cadena termina en un `style`.
 */
export function fondoDeAro(porciones: readonly PorcionDeEstado[]): string {
  if (porciones.length < 2) return "transparent";
  const total = porciones.reduce((suma, p) => suma + p.conteo, 0);
  let acumulado = 0;
  const tramos = porciones.map((porcion) => {
    const desde = porcentaje(acumulado / total);
    acumulado += porcion.conteo;
    return `${colorVerificado(porcion.color)} ${desde}% ${porcentaje(acumulado / total)}%`;
  });
  return `conic-gradient(${tramos.join(",")})`;
}

const esMixto = (marcador: MarcadorDeMapa): boolean =>
  new Set(marcador.hechos.map((hecho) => hecho.recurso)).size > 1;

function atributosDelAro(marcador: MarcadorDeMapa): string {
  const atributos = [
    diasDeAtrasoDe(marcador) === null ? "" : ' data-atrasado="1"',
    marcador.porciones.length > 1
      ? ` data-estados="${marcador.porciones.length}"`
      : "",
    esMixto(marcador) ? ' data-mixto="1"' : "",
  ];
  return atributos.join("");
}

function insigniasDe(marcador: MarcadorDeMapa): string {
  const cuantos = marcador.hechos.length;
  const orden = `<span data-orden="${marcador.orden}" style="${ORDEN}">${marcador.orden}</span>`;
  const conteo =
    cuantos > 1
      ? `<span data-hechos="${cuantos}" style="${CONTEO}">${cuantos}</span>`
      : "";
  const mixto = esMixto(marcador)
    ? `<span style="${MIXTO}">${svgDeTipo("OBRA", 11)}</span>`
    : "";
  return orden + conteo + mixto;
}

export const htmlDeMarcador = (marcador: MarcadorDeMapa): string => {
  const atraso = diasDeAtrasoDe(marcador) === null ? "" : ARO_DE_ATRASO;
  const aro = `${ARO};background:${fondoDeAro(marcador.porciones)}${atraso}`;
  const pin = `${PIN};background:${colorVerificado(marcador.color)}`;
  return `<span${atributosDelAro(marcador)} style="${aro}"><span style="${pin}">${svgDeTipo(marcador.icono)}</span>${insigniasDe(marcador)}</span>`;
};

/**
 * S4: la fecha del hecho, en fecha civil. `fechaCivilCorta` es la de
 * `shared/lib/fecha` para una fecha ya civil -el registro de un reporte o la
 * ocurrencia de una obra-, y no `fechaEnMerida`: esa convierte un instante, y
 * aca no hay instante que convertir. Un hecho sin fecha no pinta `<time>`.
 */
const fechaDeLaVentana = (hecho: HechoEnMarcador): string =>
  hecho.fechaCivil === ""
    ? ""
    : ` · <time datetime="${escapar(hecho.fechaCivil)}">${escapar(
        fechaCivilCorta(hecho.fechaCivil),
      )}</time>`;

const atrasoDeLaVentana = (dias: number | null): string =>
  dias === null
    ? ""
    : ` · <strong>Atrasado · ${dias} ${dias === 1 ? "día" : "días"}</strong>`;

const plural = (n: number, uno: string, varios: string) =>
  `${n} ${n === 1 ? uno : varios}`;

/** S8: con reportes y obras juntos, la ventana dice cuantos de cada uno. */
function desgloseDe(marcador: MarcadorDeMapa): string {
  if (!esMixto(marcador)) return "";
  const reportes = marcador.hechos.filter((h) => h.recurso === "REPORTE");
  const obras = marcador.hechos.length - reportes.length;
  return ` · ${plural(reportes.length, "reporte", "reportes")} · ${plural(obras, "obra", "obras")}`;
}

/**
 * La ventana del pin: el nombre de la calle, cuantos hechos lleva -lo mismo
 * que dice su fila-, y cada hecho con folio, tipo, estado, fecha y dias de
 * atraso. Sin datos de la persona que reporto: el mapa nunca los pide.
 */
export const htmlDeLaVentana = (marcador: MarcadorDeMapa): string => {
  const cuantos = marcador.hechos.length;
  const filas = marcador.hechos
    .map(
      (hecho) =>
        `<li style="margin-bottom:4px">` +
        `<a href="${escapar(hecho.href)}">${escapar(hecho.etiqueta)}</a> · ` +
        `${escapar(hecho.etiquetaDeTipo)} · ${escapar(hecho.etiquetaDeEstado)}` +
        `${fechaDeLaVentana(hecho)}` +
        `${atrasoDeLaVentana(hecho.diasDeAtraso)}` +
        `</li>`,
    )
    .join("");
  return (
    `<p style="margin:0 0 4px"><strong>${escapar(marcador.calleNombre)}</strong></p>` +
    `<p style="margin:0 0 8px">${cuantos} ${cuantos === 1 ? "hecho" : "hechos"} en esta calle${desgloseDe(marcador)}</p>` +
    `<ul style="margin:0;padding-left:16px">${filas}</ul>`
  );
};
