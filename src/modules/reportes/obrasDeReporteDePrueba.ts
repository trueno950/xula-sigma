import {
  cambiarEstadoDeIntervencion,
  programarObraDeReporte,
} from "@/modules/intervenciones";
import { altaDeLugar } from "@/modules/territorio";
import {
  contextoDe,
  type GentePorMunicipio,
  sembrarGente,
} from "@/shared/auth/genteDePrueba";
import { sembrar } from "@/shared/tenancy/municipiosDePrueba";
import {
  cambiarEstadoDeReporte,
  registrarReporte,
  reportePorId,
} from "./composicion";
import { comoReporteId, type MotivoDeRechazo } from "./domain";

/**
 * Andamiaje de los tests de `reportes-y-obras-coherentes` que cierran un
 * reporte con obras (S3 y S4): un reporte de Motul con sus obras programadas
 * por el caso de uso real de `intervenciones`, no por SQL a mano.
 */
let gente: GentePorMunicipio | null = null;

export const prepararReporteConObras = async (): Promise<void> => {
  await sembrar();
  gente = await sembrarGente();
};

export const admin = () => {
  if (!gente) throw new Error("Falta prepararReporteConObras() en beforeAll.");
  return contextoDe(gente, "motul", "ADMIN_MUNICIPAL");
};

export const reporteConObra = async (nombre: string) => {
  const { id: lugarId } = await altaDeLugar(
    { tipo: "comisaria", nombre, padreId: null },
    admin(),
  );
  const reporteId = await registrarReporte(
    {
      tipo: "BACHE",
      lugarId,
      calleId: null,
      referencia: null,
      descripcion: "Bache grande frente al parque principal",
      personaId: null,
    },
    admin(),
  );
  const obraId = await programarOtraObra(reporteId);
  return { reporteId, obraId };
};

export const programarOtraObra = (reporteId: string) =>
  programarObraDeReporte(
    { reporteId, tipo: "BACHE", descripcion: "Bacheo frente al parque" },
    admin(),
  );

export const moverObra = (
  id: string,
  estadoNuevo: "EN_EJECUCION" | "CANCELADA",
) => cambiarEstadoDeIntervencion({ id, estadoNuevo }, admin());

export const cerrar = (
  reporteId: string,
  cierre: "RESUELTO" | { rechazo: MotivoDeRechazo },
) =>
  cambiarEstadoDeReporte(
    {
      id: comoReporteId(reporteId),
      estadoNuevo: cierre === "RESUELTO" ? "RESUELTO" : "RECHAZADO",
      motivoDeRechazo: cierre === "RESUELTO" ? null : cierre.rechazo,
      folioDelOriginal: null,
    },
    admin(),
  );

export const estadoDe = async (reporteId: string) =>
  (await reportePorId(comoReporteId(reporteId), admin()))?.estado ?? null;
