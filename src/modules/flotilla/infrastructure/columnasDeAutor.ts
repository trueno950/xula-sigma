import type { Capturista } from "../application/puertos";
import type { ChoferId } from "../domain";

/** Las dos columnas de autoria; el CHECK `*_un_autor` exige exactamente una. */
export const columnasDeAutor = (
  registradoPor: Capturista,
): {
  registradoPorUsuarioId: string | null;
  registradoPorChoferId: ChoferId | null;
} =>
  "choferId" in registradoPor
    ? {
        registradoPorUsuarioId: null,
        registradoPorChoferId: registradoPor.choferId,
      }
    : {
        registradoPorUsuarioId: registradoPor.usuarioId,
        registradoPorChoferId: null,
      };
