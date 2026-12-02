import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ContextoActual } from "@/shared/auth/contexto";
import {
  type CargaId,
  type ChoferId,
  FotoInvalidaError,
  type VehiculoId,
  type ViajeId,
} from "../domain";
import type { RepositorioDeViajes } from "./puertos";
import type {
  LectorDeCargas,
  RepositorioDeCargas,
} from "./puertosDeCombustible";

const withTenantMock = vi.hoisted(() => vi.fn());
vi.mock("@/shared/tenancy/withTenant", () => ({ withTenant: withTenantMock }));
vi.mock("@/shared/tenancy/bitacora", () => ({ registrar: vi.fn() }));

const { crearBitacoraDeViajes, crearControlDeCombustible } = await import(
  "./index"
);

const OPERADOR: ContextoActual = {
  ayuntamientoId:
    "11111111-1111-4111-8111-111111111111" as ContextoActual["ayuntamientoId"],
  usuario: { id: "usuario-1", rol: "OPERADOR" },
  origen: "web",
};
const VEHICULO = "33333333-3333-4333-8333-333333333333" as VehiculoId;
const VIAJE = "55555555-5555-4555-8555-555555555555" as ViajeId;
const CARGA = "77777777-7777-4777-8777-777777777777" as CargaId;
const JPEG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 1]);
const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const salida = {
  vehiculoId: VEHICULO,
  choferId: "44444444-4444-4444-8444-444444444444" as ChoferId,
  motivo: "OBRA_PUBLICA" as const,
  destino: "Izamal",
  kmSalida: 12_500,
};

const guardarFotos = vi.fn();
const viajes = {
  unidadParaSalida: vi.fn(),
  choferEstaActivo: vi.fn(),
  crear: vi.fn(),
  paraRegreso: vi.fn(),
  cerrar: vi.fn(),
} satisfies RepositorioDeViajes;
const cargas = {
  unidadParaCarga: vi.fn(),
  crear: vi.fn(),
  anular: vi.fn(),
} satisfies RepositorioDeCargas;
const lector = { listar: vi.fn() } satisfies LectorDeCargas;
const bitacora = crearBitacoraDeViajes(viajes, guardarFotos);
const control = crearControlDeCombustible({
  repositorio: cargas,
  lector,
  guardarFotos,
});

beforeEach(() => {
  vi.resetAllMocks();
  withTenantMock.mockImplementation(
    (_id: unknown, trabajo: (tx: unknown) => unknown) => trabajo({}),
  );
  viajes.unidadParaSalida.mockResolvedValue({
    deBaja: false,
    enViaje: false,
    ultimoKm: 100,
  });
  viajes.choferEstaActivo.mockResolvedValue(true);
  viajes.crear.mockResolvedValue(VIAJE);
  viajes.paraRegreso.mockResolvedValue({ kmSalida: 12_500, cerrado: false });
  cargas.unidadParaCarga.mockResolvedValue({ deBaja: false, ultimoKm: 100 });
  cargas.crear.mockResolvedValue(CARGA);
});

const momentos = () =>
  guardarFotos.mock.calls[0]?.[1].fotos.map(
    (foto: { momento: string }) => foto.momento,
  );

describe("las fotos de una captura", () => {
  it("la salida guarda la foto del odometro del viaje que abrio, y no la pasa al viaje", async () => {
    await bitacora.salida({ ...salida, fotoDelOdometro: JPEG }, OPERADOR);

    expect(viajes.crear.mock.calls[0]?.[1]).not.toHaveProperty(
      "fotoDelOdometro",
    );
    expect(guardarFotos.mock.calls[0]?.[1]).toMatchObject({
      ayuntamientoId: OPERADOR.ayuntamientoId,
      destino: { viajeId: VIAJE },
    });
    expect(momentos()).toEqual(["SALIDA"]);
  });

  it("sin foto, la salida no llama al guardado", async () => {
    await bitacora.salida(salida, OPERADOR);

    expect(guardarFotos.mock.calls[0]?.[1].fotos ?? []).toEqual([]);
  });

  it("una foto que no es imagen rechaza la salida antes de abrir el viaje", async () => {
    await expect(
      bitacora.salida(
        { ...salida, fotoDelOdometro: new Uint8Array([1, 2]) },
        OPERADOR,
      ),
    ).rejects.toBeInstanceOf(FotoInvalidaError);
    expect(withTenantMock).not.toHaveBeenCalled();
  });

  it("el regreso guarda su foto en el viaje que cierra", async () => {
    await bitacora.regreso(
      { viajeId: VIAJE, kmLlegada: 12_600, fotoDelOdometro: PNG },
      OPERADOR,
    );

    expect(guardarFotos.mock.calls[0]?.[1].destino).toEqual({ viajeId: VIAJE });
    expect(momentos()).toEqual(["REGRESO"]);
  });

  it("la carga guarda el odometro y el ticket en la carga que registro", async () => {
    await control.registrar(
      {
        vehiculoId: VEHICULO,
        litros: 40,
        km: 500,
        folio: "T-1",
        fotoDelOdometro: JPEG,
        fotoDelTicket: PNG,
      },
      OPERADOR,
    );

    expect(cargas.crear.mock.calls[0]?.[1]).not.toHaveProperty("fotoDelTicket");
    expect(guardarFotos.mock.calls[0]?.[1].destino).toEqual({ cargaId: CARGA });
    expect(momentos()).toEqual(["ODOMETRO_DE_CARGA", "TICKET_DE_CARGA"]);
  });
});
