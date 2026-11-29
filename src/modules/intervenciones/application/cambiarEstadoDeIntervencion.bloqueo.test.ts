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
 * S2 y S4 de `reportes-y-obras-coherentes`: el reporte se bloquea antes de
 * contar sus obras, y cancelar la ultima abierta lo resuelve solo si otra se
 * finalizo. La carrera real la prueba
 * `reporteConVariasObras.concurrente.integration.test.ts`.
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

describe("bloqueo y cancelacion del reporte ligado", () => {
  it("bloquea el reporte antes de contar sus obras", async () => {
    vi.mocked(repositorio.buscarPorId).mockResolvedValue(
      guardada("EN_EJECUCION", reporteId),
    );

    await cambiar()(
      { id: intervencionId, estadoNuevo: "FINALIZADA" },
      contexto(),
    );

    const [bloqueo] = vi.mocked(reportes.de).mock.invocationCallOrder;
    const [conteo] = vi.mocked(repositorio.estadosDeObrasDelReporte).mock
      .invocationCallOrder;
    expect(bloqueo).toBeLessThan(conteo ?? 0);
  });

  it.each([
    ["con otra finalizada lo resuelve", ["FINALIZADA", "CANCELADA"], 1],
    ["sin ninguna finalizada lo deja como esta", ["CANCELADA"], 0],
  ] as const)(
    "cancelar la ultima abierta %s",
    async (_caso, estados, veces) => {
      vi.mocked(repositorio.buscarPorId).mockResolvedValue(
        guardada("PLANIFICADA", reporteId),
      );
      vi.mocked(repositorio.estadosDeObrasDelReporte).mockResolvedValue(
        estados,
      );

      await cambiar()(
        { id: intervencionId, estadoNuevo: "CANCELADA" },
        contexto(),
      );

      expect(reportes.mover).toHaveBeenCalledTimes(veces);
    },
  );

  it("un reporte que no se puede bloquear revierte la transicion", async () => {
    vi.mocked(repositorio.buscarPorId).mockResolvedValue(
      guardada("EN_EJECUCION", reporteId),
    );
    vi.mocked(reportes.de).mockResolvedValue(null);

    await expect(
      cambiar()({ id: intervencionId, estadoNuevo: "FINALIZADA" }, contexto()),
    ).rejects.toBeInstanceOf(NoEncontradoError);
    expect(reportes.mover).not.toHaveBeenCalled();
  });
});
