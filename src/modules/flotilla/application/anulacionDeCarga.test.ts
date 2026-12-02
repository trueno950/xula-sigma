import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ContextoActual } from "@/shared/auth/contexto";
import { NoAutorizadoError, NoEncontradoError } from "@/shared/lib/errores";
import type { CargaId } from "../domain";
import type {
  LectorDeCargas,
  RepositorioDeCargas,
} from "./puertosDeCombustible";

const withTenantMock = vi.hoisted(() => vi.fn());
const registrarMock = vi.hoisted(() => vi.fn());
vi.mock("@/shared/tenancy/withTenant", () => ({ withTenant: withTenantMock }));
vi.mock("@/shared/tenancy/bitacora", () => ({ registrar: registrarMock }));

const { crearControlDeCombustible } = await import("./controlDeCombustible");

const contextoCon = (
  rol: ContextoActual["usuario"]["rol"],
): ContextoActual => ({
  ayuntamientoId:
    "11111111-1111-4111-8111-111111111111" as ContextoActual["ayuntamientoId"],
  usuario: { id: "usuario-1", rol },
  origen: "web",
});
const OPERADOR = contextoCon("OPERADOR");
const CARGA = "55555555-5555-4555-8555-555555555555" as CargaId;

const repositorio = {
  unidadParaCarga: vi.fn(),
  crear: vi.fn(),
  anular: vi.fn(),
} satisfies RepositorioDeCargas;
const lector = { listar: vi.fn() } satisfies LectorDeCargas;
const control = crearControlDeCombustible({
  repositorio,
  lector,
  guardarFotos: vi.fn(),
});

beforeEach(() => {
  vi.resetAllMocks();
  withTenantMock.mockImplementation(
    (_id: unknown, trabajo: (tx: unknown) => unknown) => trabajo({}),
  );
});

describe("anular una carga", () => {
  const ADMIN = contextoCon("ADMIN_MUNICIPAL");

  it("la anula el administrador y deja traza", async () => {
    repositorio.anular.mockResolvedValue(true);

    await control.anular(CARGA, ADMIN);

    expect(repositorio.anular).toHaveBeenCalledWith({}, CARGA, "usuario-1");
    expect(registrarMock).toHaveBeenCalledWith(
      {},
      expect.objectContaining({
        accion: "ANULACION_DE_CARGA",
        entidadId: CARGA,
      }),
    );
  });

  it("una carga ya anulada o de otro municipio es no encontrada", async () => {
    repositorio.anular.mockResolvedValue(false);

    await expect(control.anular(CARGA, ADMIN)).rejects.toThrow(
      NoEncontradoError,
    );
    expect(registrarMock).not.toHaveBeenCalled();
  });

  it("el mostrador registra cargas pero no las anula", async () => {
    await expect(control.anular(CARGA, OPERADOR)).rejects.toThrow(
      NoAutorizadoError,
    );
    expect(repositorio.anular).not.toHaveBeenCalled();
  });
});
