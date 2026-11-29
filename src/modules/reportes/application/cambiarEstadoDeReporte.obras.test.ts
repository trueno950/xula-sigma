import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ContextoActual } from "@/shared/auth/contexto";
import {
  comoReporteId,
  type EstadoDeReporte,
  type MotivoDeRechazo,
  ReporteConObrasAbiertasError,
} from "../domain";
import type { ReporteGuardado, RepositorioDeReportes } from "./puertos";
import type { ObrasDelReporte } from "./puertosDeObras";

/**
 * S3 y S4 de `reportes-y-obras-coherentes`: cerrar un reporte -resolverlo o
 * rechazarlo, tambien como duplicado- exige que no le quede obra abierta, y
 * la fila se bloquea antes de contar. El conteo real contra Postgres esta en
 * `cierreConObrasAbiertas.integration.test.ts`.
 */
const withTenantMock = vi.hoisted(() => vi.fn());

vi.mock("@/shared/tenancy/withTenant", () => ({ withTenant: withTenantMock }));
vi.mock("@/shared/tenancy/bitacora", () => ({ registrar: vi.fn() }));
vi.mock("@/shared/notificaciones/notificar", () => ({
  publicarActualizacion: vi.fn(),
}));

const { crearCambiarEstadoDeReporte } = await import(
  "./cambiarEstadoDeReporte"
);

const tx = {};
const reporteId = comoReporteId("11111111-1111-4111-8111-111111111111");
const contexto = {
  ayuntamientoId: "motul" as ContextoActual["ayuntamientoId"],
  usuario: { id: "usuario-1", rol: "ADMIN_MUNICIPAL" },
  origen: "web",
} satisfies ContextoActual;

const repositorio: Pick<
  RepositorioDeReportes,
  "buscarPorId" | "candidatoAOriginalPorFolio" | "aplicarTransicion"
> = {
  buscarPorId: vi.fn(),
  candidatoAOriginalPorFolio: vi.fn(),
  aplicarTransicion: vi.fn(),
};
const obras: ObrasDelReporte = { contarAbiertas: vi.fn() };
const cambiar = crearCambiarEstadoDeReporte({
  repositorio,
  movimientos: { agregar: vi.fn() },
  obras,
});

const entrada = (
  estadoNuevo: EstadoDeReporte,
  motivoDeRechazo: MotivoDeRechazo | null = null,
) => ({ id: reporteId, estadoNuevo, motivoDeRechazo, folioDelOriginal: null });

beforeEach(() => {
  vi.clearAllMocks();
  withTenantMock.mockImplementation(
    (_id: unknown, trabajo: (actualTx: unknown) => unknown) => trabajo(tx),
  );
  vi.mocked(repositorio.buscarPorId).mockResolvedValue({
    id: reporteId,
    estado: "EN_ATENCION",
  } as ReporteGuardado);
  vi.mocked(repositorio.aplicarTransicion).mockResolvedValue(true);
  vi.mocked(obras.contarAbiertas).mockResolvedValue(1);
});

describe("cerrar un reporte con obras abiertas", () => {
  it.each([
    ["resolverlo", entrada("RESUELTO")],
    ["rechazarlo", entrada("RECHAZADO", "FUERA_DE_COMPETENCIA")],
  ])("%s se rechaza sin tocar la fila", async (_caso, datos) => {
    await expect(cambiar(datos, contexto)).rejects.toBeInstanceOf(
      ReporteConObrasAbiertasError,
    );

    expect(obras.contarAbiertas).toHaveBeenCalledWith(tx, reporteId);
    expect(repositorio.aplicarTransicion).not.toHaveBeenCalled();
  });

  it("marcarlo duplicado tambien se rechaza, antes de buscar el original", async () => {
    await expect(
      cambiar(
        {
          ...entrada("RECHAZADO", "DUPLICADO"),
          folioDelOriginal: "REP-2026-000002",
        },
        contexto,
      ),
    ).rejects.toBeInstanceOf(ReporteConObrasAbiertasError);

    expect(repositorio.candidatoAOriginalPorFolio).not.toHaveBeenCalled();
  });

  it("sin obras abiertas, se cierra como siempre", async () => {
    vi.mocked(obras.contarAbiertas).mockResolvedValue(0);

    await cambiar(entrada("RESUELTO"), contexto);

    expect(repositorio.aplicarTransicion).toHaveBeenCalled();
  });

  it("pasar a en atencion no cuenta obras: no cierra nada", async () => {
    vi.mocked(repositorio.buscarPorId).mockResolvedValue({
      id: reporteId,
      estado: "RECIBIDO",
    } as ReporteGuardado);

    await cambiar(entrada("EN_ATENCION"), contexto);

    expect(obras.contarAbiertas).not.toHaveBeenCalled();
    expect(repositorio.aplicarTransicion).toHaveBeenCalled();
  });

  it("bloquea la fila del reporte antes de contar sus obras", async () => {
    await cambiar(entrada("RESUELTO"), contexto).catch(() => {});

    expect(repositorio.buscarPorId).toHaveBeenCalledWith(tx, reporteId, {
      bloquear: true,
    });
    const [lectura] = vi.mocked(repositorio.buscarPorId).mock
      .invocationCallOrder;
    const [conteo] = vi.mocked(obras.contarAbiertas).mock.invocationCallOrder;
    expect(lectura).toBeLessThan(conteo ?? 0);
  });
});
