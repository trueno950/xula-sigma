import type { FinDeBajosRecursos } from "../domain";

/** Como se lee el fin dentro del cierre: «…y para {fin}, se extiende…». */
export const FINES_LEGALES = "los fines legales que a la persona convengan";

export const REDACCION_DE_FIN: Record<FinDeBajosRecursos, string> = {
  BECA_ESCOLAR: "su trámite de beca escolar",
  APOYO_SOCIAL: "su solicitud a un programa de apoyo social",
  SERVICIOS_DE_SALUD: "sus trámites de servicios de salud",
  TRAMITE_ESCOLAR: "sus trámites escolares",
  FINES_LEGALES,
};
