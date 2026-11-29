import { vi } from "vitest";
import type { ContextoActual } from "@/shared/auth/contexto";
import { comoIntervencionId } from "../domain";
import type {
  IntervencionGuardada,
  RepositorioDeIntervenciones,
} from "./puertos";
import type { ReportesParaObra } from "./puertosDeReportes";

/**
 * Dobles de los dos archivos que prueban el cierre del reporte desde la obra
 * (`cambiarEstadoDeIntervencion.reporte.test.ts` y `.bloqueo.test.ts`): viven
 * aca para que partir el tema por la metrica de lineas no duplique el
 * escenario.
 */
export const reporteId = "55555555-5555-4555-8555-555555555555";
export const intervencionId = "33333333-3333-4333-8333-333333333333";

export const contexto = (): ContextoActual => ({
  ayuntamientoId:
    "11111111-1111-4111-8111-111111111111" as ContextoActual["ayuntamientoId"],
  usuario: { id: "usuario-1", rol: "ADMIN_MUNICIPAL" },
  origen: "web",
});

export const guardada = (
  estado: IntervencionGuardada["estado"],
  ligado: string | null,
) =>
  ({
    id: comoIntervencionId(intervencionId),
    estado,
    reporteId: ligado,
  }) as IntervencionGuardada;

export const repositorio: Pick<
  RepositorioDeIntervenciones,
  "buscarPorId" | "aplicarTransicion" | "estadosDeObrasDelReporte"
> = {
  buscarPorId: vi.fn(),
  aplicarTransicion: vi.fn().mockResolvedValue(true),
  estadosDeObrasDelReporte: vi.fn(),
};
export const reportes: ReportesParaObra = { de: vi.fn(), mover: vi.fn() };

/** Por defecto: el reporte existe y la obra que se mueve es la unica, ya finalizada. */
export const prepararDobles = () => {
  vi.mocked(repositorio.aplicarTransicion).mockResolvedValue(true);
  vi.mocked(reportes.mover).mockResolvedValue("MOVIDO");
  vi.mocked(reportes.de).mockResolvedValue({
    id: reporteId,
    estado: "EN_ATENCION",
    lugarId: "lugar-1",
    calleId: null,
  });
  vi.mocked(repositorio.estadosDeObrasDelReporte).mockResolvedValue([
    "FINALIZADA",
  ]);
};
