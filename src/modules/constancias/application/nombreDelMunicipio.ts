/**
 * `ayuntamientos.nombre` no tiene una forma fija: el alta lo guarda como lo
 * escribe quien provisiona, y hay municipios con «Tepakán» y con «H.
 * Ayuntamiento de Motul de Carrillo Puerto, Yucatán». La constancia necesita
 * las dos piezas por separado -la institucion para el membrete y el
 * municipio para el texto- sin repetir el prefijo ni el estado.
 */
const PREFIJO = /^h\.?\s*ayuntamiento\s+de\s+/i;
const ESTADO_AL_FINAL = /,\s*yucat[aá]n\s*$/i;

export function nombresDelMunicipio(nombre: string): {
  institucion: string;
  municipio: string;
} {
  const municipio = nombre
    .trim()
    .replace(PREFIJO, "")
    .replace(ESTADO_AL_FINAL, "");
  return { institucion: `H. Ayuntamiento de ${municipio}`, municipio };
}
