import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ContextoActual } from "@/shared/auth/contexto";
import { NoAutorizadoError, NoEncontradoError } from "@/shared/lib/errores";
import {
  ChoferDeBajaError,
  type ChoferId,
  KmDeLlegadaMenorError,
  KmDeSalidaMenorError,
  VehiculoDeBajaError,
  type VehiculoId,
  ViajeAbiertoError,
  ViajeCerradoError,
  type ViajeId,
} from "../domain";
import type { RepositorioDeViajes } from "./puertos";

const withTenantMock = vi.hoisted(() => vi.fn());
const registrarMock = vi.hoisted(() => vi.fn());
vi.mock("@/shared/tenancy/withTenant", () => ({ withTenant: withTenantMock }));
vi.mock("@/shared/tenancy/bitacora", () => ({ registrar: registrarMock }));

const { crearBitacoraDeViajes } = await import("./index");

const contextoCon = (
  rol: ContextoActual["usuario"]["rol"],
): ContextoActual => ({
  ayuntamientoId:
    "11111111-1111-4111-8111-111111111111" as ContextoActual["ayuntamientoId"],
  usuario: { id: "usuario-1", rol },
  origen: "web",
});
const OPERADOR = contextoCon("OPERADOR");
const VIAJE = "55555555-5555-4555-8555-555555555555" as ViajeId;
const salida = {
  vehiculoId: "33333333-3333-4333-8333-333333333333" as VehiculoId,
  choferId: "44444444-4444-4444-8444-444444444444" as ChoferId,
  motivo: "OBRA_PUBLICA" as const,
  destino: "Izamal",
  kmSalida: 12_500,
};

const repositorio = {
  unidadParaSalida: vi.fn(),
  choferEstaActivo: vi.fn(),
  crear: vi.fn(),
  paraRegreso: vi.fn(),
  cerrar: vi.fn(),
} satisfies RepositorioDeViajes;
const viajes = crearBitacoraDeViajes(repositorio, vi.fn());

beforeEach(() => {
  vi.clearAllMocks();
  withTenantMock.mockImplementation(
    (_id: unknown, trabajo: (tx: unknown) => unknown) => trabajo({}),
  );
  repositorio.unidadParaSalida.mockResolvedValue({
    deBaja: false,
    enViaje: false,
    ultimoKm: 12_480,
  });
  repositorio.choferEstaActivo.mockResolvedValue(true);
  repositorio.crear.mockResolvedValue(VIAJE);
  repositorio.paraRegreso.mockResolvedValue({
    kmSalida: 12_500,
    cerrado: false,
  });
});

describe("salida de un viaje", () => {
  it("el operador registra la salida con su usuario y deja traza", async () => {
    await expect(viajes.salida(salida, OPERADOR)).resolves.toBe(VIAJE);

    expect(repositorio.crear).toHaveBeenCalledWith(
      {},
      {
        ...salida,
        ayuntamientoId: OPERADOR.ayuntamientoId,
        registradoPor: { usuarioId: "usuario-1" },
      },
    );
    expect(registrarMock).toHaveBeenCalledWith(
      {},
      expect.objectContaining({
        accion: "SALIDA_DE_VIAJE",
        entidad: "viajes",
        entidadId: VIAJE,
      }),
    );
  });

  it("CONSULTA no registra viajes", async () => {
    await expect(
      viajes.salida(salida, contextoCon("CONSULTA")),
    ).rejects.toThrow(NoAutorizadoError);
  });

  it.each([
    [
      "un vehiculo de otro municipio",
      () => repositorio.unidadParaSalida.mockResolvedValue(null),
      NoEncontradoError,
    ],
    [
      "un vehiculo de baja",
      () =>
        repositorio.unidadParaSalida.mockResolvedValue({
          deBaja: true,
          enViaje: false,
          ultimoKm: 0,
        }),
      VehiculoDeBajaError,
    ],
    [
      "un vehiculo en viaje",
      () =>
        repositorio.unidadParaSalida.mockResolvedValue({
          deBaja: false,
          enViaje: true,
          ultimoKm: 0,
        }),
      ViajeAbiertoError,
    ],
    [
      "un chofer de otro municipio",
      () => repositorio.choferEstaActivo.mockResolvedValue(null),
      NoEncontradoError,
    ],
    [
      "un chofer de baja",
      () => repositorio.choferEstaActivo.mockResolvedValue(false),
      ChoferDeBajaError,
    ],
  ] as const)("rechaza %s sin guardar", async (_caso, preparar, error) => {
    preparar();

    await expect(viajes.salida(salida, OPERADOR)).rejects.toThrow(error);
    expect(repositorio.crear).not.toHaveBeenCalled();
    expect(registrarMock).not.toHaveBeenCalled();
  });

  it("rechaza un km de salida menor que el ultimo del vehiculo", async () => {
    await expect(
      viajes.salida({ ...salida, kmSalida: 12_479 }, OPERADOR),
    ).rejects.toThrow(KmDeSalidaMenorError);
    expect(repositorio.crear).not.toHaveBeenCalled();
  });
});

describe("regreso de un viaje", () => {
  it("cierra el viaje con el km de llegada y deja traza", async () => {
    await viajes.regreso({ viajeId: VIAJE, kmLlegada: 12_560 }, OPERADOR);

    expect(repositorio.cerrar).toHaveBeenCalledWith({}, VIAJE, {
      kmLlegada: 12_560,
      registradoPor: { usuarioId: "usuario-1" },
    });
    expect(registrarMock).toHaveBeenCalledWith(
      {},
      expect.objectContaining({
        accion: "REGRESO_DE_VIAJE",
        entidadId: VIAJE,
      }),
    );
  });

  it.each([
    [
      "un viaje de otro municipio",
      () => repositorio.paraRegreso.mockResolvedValue(null),
      NoEncontradoError,
    ],
    [
      "un viaje ya cerrado",
      () =>
        repositorio.paraRegreso.mockResolvedValue({
          kmSalida: 1,
          cerrado: true,
        }),
      ViajeCerradoError,
    ],
  ] as const)("rechaza %s", async (_caso, preparar, error) => {
    preparar();

    await expect(
      viajes.regreso({ viajeId: VIAJE, kmLlegada: 12_560 }, OPERADOR),
    ).rejects.toThrow(error);
    expect(repositorio.cerrar).not.toHaveBeenCalled();
  });

  it("rechaza llegar con menos km que los de salida", async () => {
    await expect(
      viajes.regreso({ viajeId: VIAJE, kmLlegada: 12_499 }, OPERADOR),
    ).rejects.toThrow(KmDeLlegadaMenorError);
    expect(repositorio.cerrar).not.toHaveBeenCalled();
  });
});
