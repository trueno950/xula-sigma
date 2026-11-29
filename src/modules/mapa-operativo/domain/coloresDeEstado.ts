/**
 * Un color por estado, decidido aca -en el servidor- y enviado como dato:
 * el cliente no elige colores de estado (antipatron 13 de `AGENTS.md` es el
 * mismo criterio aplicado a la marca). Con dos estados del mismo recurso no
 * se puede repetir color, porque el pin es lo unico que distingue uno de
 * otro a primera vista; entre recursos si se repite, y la leyenda los separa
 * por su etiqueta.
 *
 * El color dice el avance y no el estado de un recurso: el mapa existe para
 * ver lo abierto, asi que lo que nadie atiende resalta en azul y lo cerrado
 * sin hacerse se apaga en gris. En curso y terminado son las senales de aviso
 * y de exito de `DESIGN.md` -las mismas de sus insignias-, en hex porque
 * `colorVerificado` solo deja pasar esa forma a una hoja de estilo. Rechazado
 * y cancelado son rojos en su insignia y aca no: en un mapa el rojo llama la
 * atencion hacia lo que ya no pide ninguna.
 */
const SIN_ATENDER = "#1e4798";
const EN_CURSO = "#945000";
const TERMINADO = "#1d6835";
const CERRADO_SIN_HACERSE = "#66635e";

const COLOR_DE_ESTADO: Readonly<Record<string, string>> = {
  RECIBIDO: SIN_ATENDER,
  EN_ATENCION: EN_CURSO,
  RESUELTO: TERMINADO,
  RECHAZADO: CERRADO_SIN_HACERSE,
  PLANIFICADA: SIN_ATENDER,
  EN_EJECUCION: EN_CURSO,
  FINALIZADA: TERMINADO,
  CANCELADA: CERRADO_SIN_HACERSE,
};

/** Un estado que el mapa no conoce no hereda el color de otro. */
export const COLOR_DE_ESTADO_DESCONOCIDO = "#4b5563";

export const colorDeEstado = (estado: string): string =>
  COLOR_DE_ESTADO[estado] ?? COLOR_DE_ESTADO_DESCONOCIDO;

const FORMA_DE_COLOR = /^#[0-9a-f]{6}$/i;

/**
 * Un color que no tiene la forma de la paleta no se escribe: cae al gris
 * neutro. Es la unica salida de esta paleta hacia una hoja de estilo, y una
 * hoja de estilo admite `;` y `url()`, asi que lo que entra se verifica por
 * forma y no se confia en el llamador.
 */
export const colorVerificado = (color: string): string =>
  FORMA_DE_COLOR.test(color) ? color : COLOR_DE_ESTADO_DESCONOCIDO;
