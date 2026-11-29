import { beforeEach, describe, expect, it, vi } from "vitest";
import { NoEncontradoError } from "@/shared/lib/errores";
import {
  contexto,
  guardada,
  intervencionId,
  prepararDobles,
  reporteId,
  reportes,
  repositorio,
} from "./cierreDelReporteDePrueba";

/**
 * S3 de `intervenciones-trazabilidad` y S1 de `reportes-y-obras-coherentes`:
 * finalizar la obra resuelve su reporte solo si ya no le queda otra abierta.
 * El bloqueo y la cancelacion estan en `.bloqueo.test.ts`; el conteo real, en
 * `reporteConVariasObras.integration.test.ts`.
 */
const tx = {};
const withTenantMock = vi.hoisted(() => vi.fn());
const registrarMock = vi.hoisted(() => vi.fn());

vi.mock("@/shared/tenancy/withTenant", () => ({ withTenant: withTenantMock }));
vi.mock("@/shared/tenancy/bitacora", () => ({ registrar: registrarMock }));
vi.mock("@/shared/notificaciones/notificar", () => ({
  publicarActualizacion: vi.fn(),
}));

const { crearCambiarEstadoDeIntervencion } = await import(
  "./cambiarEstadoDeIntervencion"
);

const cambiar = () =>
  crearCambiarEstadoDeIntervencion({ repositorio, reportes });

beforeEach(() => {
  vi.clearAllMocks();
  withTenantMock.mockImplementation(
    (_id: unknown, trabajo: (actualTx: unknown) => unknown) => trabajo(tx),
  );
  prepararDobles();
});

describe("cierre del reporte ligado a la obra", () => {
  it("finalizar la obra cierra su reporte como resuelto, en la misma transaccion", async () => {
    vi.mocked(repositorio.buscarPorId).mockResolvedValue(
      guardada("EN_EJECUCION", reporteId),
    );

    await cambiar()(
      { id: intervencionId, estadoNuevo: "FINALIZADA" },
      contexto(),
    );

    expect(reportes.mover).toHaveBeenCalledWith(tx, {
      reporteId,
      estadoNuevo: "RESUELTO",
      contexto: contexto(),
    });
    expect(vi.mocked(reportes.mover).mock.calls[0]?.[0]).toBe(tx);
  });

  it("pasar a en ejecucion no mira el reporte", async () => {
    vi.mocked(repositorio.buscarPorId).mockResolvedValue(
      guardada("PLANIFICADA", reporteId),
    );

    await cambiar()(
      { id: intervencionId, estadoNuevo: "EN_EJECUCION" },
      contexto(),
    );

    expect(reportes.de).not.toHaveBeenCalled();
    expect(reportes.mover).not.toHaveBeenCalled();
  });

  it("con otra obra abierta, finalizar deja el reporte como esta", async () => {
    vi.mocked(repositorio.buscarPorId).mockResolvedValue(
      guardada("EN_EJECUCION", reporteId),
    );
    vi.mocked(repositorio.estadosDeObrasDelReporte).mockResolvedValue([
      "FINALIZADA",
      "PLANIFICADA",
    ]);

    await cambiar()(
      { id: intervencionId, estadoNuevo: "FINALIZADA" },
      contexto(),
    );

    expect(repositorio.estadosDeObrasDelReporte).toHaveBeenCalledWith(
      tx,
      reporteId,
    );
    expect(reportes.mover).not.toHaveBeenCalled();
  });

  it("finalizar una obra sin reporte no toca ningun reporte", async () => {
    vi.mocked(repositorio.buscarPorId).mockResolvedValue(
      guardada("EN_EJECUCION", null),
    );

    await cambiar()(
      { id: intervencionId, estadoNuevo: "FINALIZADA" },
      contexto(),
    );

    expect(reportes.mover).not.toHaveBeenCalled();
  });

  it("un reporte que desaparecio al finalizar revierte la transicion", async () => {
    vi.mocked(repositorio.buscarPorId).mockResolvedValue(
      guardada("EN_EJECUCION", reporteId),
    );
    vi.mocked(reportes.mover).mockResolvedValue("AUSENTE");

    await expect(
      cambiar()({ id: intervencionId, estadoNuevo: "FINALIZADA" }, contexto()),
    ).rejects.toBeInstanceOf(NoEncontradoError);
  });
});
