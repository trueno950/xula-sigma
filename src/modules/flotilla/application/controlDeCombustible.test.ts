import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ContextoActual } from "@/shared/auth/contexto";
import { NoAutorizadoError, NoEncontradoError } from "@/shared/lib/errores";
import {
  type CargaId,
  KmDeCargaMenorError,
  VehiculoDeBajaError,
  type VehiculoId,
} from "../domain";
import type {
  CargaGuardada,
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
const VEHICULO = "33333333-3333-4333-8333-333333333333" as VehiculoId;
const OTRO = "44444444-4444-4444-8444-444444444444" as VehiculoId;
const CARGA = "55555555-5555-4555-8555-555555555555" as CargaId;
const carga = { vehiculoId: VEHICULO, litros: 40.5, km: 12_900, folio: "T-88" };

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

describe("registrar una carga", () => {
  it("guarda con quien la registro y deja traza", async () => {
    repositorio.unidadParaCarga.mockResolvedValue({
      deBaja: false,
      ultimoKm: 12_500,
    });
    repositorio.crear.mockResolvedValue(CARGA);

    expect(await control.registrar(carga, OPERADOR)).toBe(CARGA);
    expect(repositorio.crear).toHaveBeenCalledWith(
      {},
      {
        ...carga,
        ayuntamientoId: OPERADOR.ayuntamientoId,
        registradoPor: { usuarioId: "usuario-1" },
      },
    );
    expect(registrarMock).toHaveBeenCalledWith(
      {},
      expect.objectContaining({
        accion: "CARGA_DE_COMBUSTIBLE",
        entidad: "cargas_de_combustible",
        entidadId: CARGA,
      }),
    );
  });

  it.each([
    ["una unidad de otro municipio", null, NoEncontradoError],
    ["una unidad de baja", { deBaja: true, ultimoKm: 0 }, VehiculoDeBajaError],
    [
      "menos km que el ultimo conocido",
      { deBaja: false, ultimoKm: 13_000 },
      KmDeCargaMenorError,
    ],
  ])("rechaza %s sin guardar ni dejar traza", async (_caso, unidad, error) => {
    repositorio.unidadParaCarga.mockResolvedValue(unidad);

    await expect(control.registrar(carga, OPERADOR)).rejects.toThrow(error);
    expect(repositorio.crear).not.toHaveBeenCalled();
    expect(registrarMock).not.toHaveBeenCalled();
  });

  it("consulta no registra cargas", async () => {
    await expect(
      control.registrar(carga, contextoCon("CONSULTA")),
    ).rejects.toThrow(NoAutorizadoError);
    expect(repositorio.unidadParaCarga).not.toHaveBeenCalled();
  });
});

const guardada = (
  vehiculoId: VehiculoId,
  km: number,
  dia: string,
): CargaGuardada => ({
  id: CARGA,
  vehiculoId,
  numeroEconomico: vehiculoId === VEHICULO ? "P-01" : "P-02",
  litros: 40,
  km,
  folio: "T-1",
  cargadaEn: new Date(`${dia}T15:00:00Z`),
  diaDeCarga: dia,
  fotos: [],
  capturadoPorChofer: false,
});

describe("listado de cargas", () => {
  it("calcula el rendimiento por unidad, aunque las cargas lleguen mezcladas", async () => {
    lector.listar.mockResolvedValue([
      guardada(VEHICULO, 1000, "2026-11-01"),
      guardada(OTRO, 5000, "2026-11-02"),
      guardada(VEHICULO, 1400, "2026-11-03"),
      guardada(OTRO, 5200, "2026-11-04"),
    ]);

    const cargas = await control.listar({}, OPERADOR);

    expect(cargas.map((c) => [c.numeroEconomico, c.rendimiento])).toEqual([
      ["P-02", 5],
      ["P-01", 10],
      ["P-02", null],
      ["P-01", null],
    ]);
  });

  it("el rango de dias filtra despues de calcular, asi la primera del rango tiene rendimiento", async () => {
    lector.listar.mockResolvedValue([
      guardada(VEHICULO, 1000, "2026-10-31"),
      guardada(VEHICULO, 1400, "2026-11-01"),
    ]);

    const cargas = await control.listar({ desde: "2026-11-01" }, OPERADOR);

    expect(cargas).toHaveLength(1);
    expect(cargas[0]?.rendimiento).toBe(10);
  });
});

describe("combustible de una unidad", () => {
  it("da sus ultimas cargas y el promedio de sus rendimientos", async () => {
    lector.listar.mockResolvedValue([
      guardada(VEHICULO, 1000, "2026-11-01"),
      guardada(VEHICULO, 1400, "2026-11-02"),
      guardada(VEHICULO, 1640, "2026-11-03"),
    ]);

    const resumen = await control.deVehiculo(VEHICULO, OPERADOR);

    expect(lector.listar).toHaveBeenCalledWith({}, { vehiculoId: VEHICULO });
    expect(resumen.rendimientoPromedio).toBe(8);
    expect(resumen.cargas.map((c) => c.km)).toEqual([1640, 1400, 1000]);
  });

  it("sin cargas con rendimiento no hay promedio", async () => {
    lector.listar.mockResolvedValue([guardada(VEHICULO, 1000, "2026-11-01")]);

    expect(
      (await control.deVehiculo(VEHICULO, OPERADOR)).rendimientoPromedio,
    ).toBeNull();
  });
});
