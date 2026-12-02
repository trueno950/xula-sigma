import { beforeEach, describe, expect, it, vi } from "vitest";
import { NoEncontradoError } from "@/shared/lib/errores";
import type { AyuntamientoId } from "@/shared/tenancy/ayuntamientoId";
import {
  type ChoferId,
  FotoFaltanteError,
  PinIncorrectoError,
  SinViajeAbiertoError,
  type VehiculoId,
  type ViajeId,
} from "../domain";

const withTenantMock = vi.hoisted(() => vi.fn());
vi.mock("@/shared/tenancy/withTenant", () => ({ withTenant: withTenantMock }));

const { crearCapturaDeChofer } = await import("./capturaDeChofer");

const MOTUL = "11111111-1111-4111-8111-111111111111" as AyuntamientoId;
const VEHICULO = "22222222-2222-4222-8222-222222222222" as VehiculoId;
const CHOFER = "33333333-3333-4333-8333-333333333333" as ChoferId;
const VIAJE = "44444444-4444-4444-8444-444444444444" as ViajeId;
const FOTO = Uint8Array.from([0xff, 0xd8, 0xff]);

const lector = { unidad: vi.fn(), choferesConPin: vi.fn() };
const verificarPin = vi.fn();
const viajes = { salidaComo: vi.fn(), regresoComo: vi.fn() };
const combustible = { registrarComo: vi.fn() };
const captura = crearCapturaDeChofer({
  lector,
  verificarPin,
  viajes,
  combustible,
});

const identidad = {
  ayuntamientoId: MOTUL,
  vehiculoId: VEHICULO,
  choferId: CHOFER,
  pin: "4815",
  ip: "189.203.10.7",
  origen: "https://motul.xula.mx",
};
const autoriaDelChofer = {
  ayuntamientoId: MOTUL,
  registradoPor: { choferId: CHOFER },
  actor: null,
  origen: "https://motul.xula.mx",
};
const unidad = (viajeAbierto: { id: ViajeId; kmSalida: number } | null) => ({
  id: VEHICULO,
  numeroEconomico: "P-01",
  descripcion: "Pipa",
  ultimoKm: 1000,
  viajeAbierto,
});

beforeEach(() => {
  vi.resetAllMocks();
  withTenantMock.mockImplementation(
    (_id: unknown, trabajo: (tx: unknown) => unknown) => trabajo({}),
  );
  verificarPin.mockResolvedValue(true);
});

describe("captura del chofer", () => {
  it("la salida la firma el chofer y sin actor de usuario", async () => {
    viajes.salidaComo.mockResolvedValue(VIAJE);

    await captura.salida(identidad, {
      motivo: "OBRA_PUBLICA",
      destino: "Kini",
      kmSalida: 1010,
      fotoDelOdometro: FOTO,
    });

    expect(verificarPin).toHaveBeenCalledWith(MOTUL, {
      choferId: CHOFER,
      pin: "4815",
      ip: "189.203.10.7",
    });
    expect(viajes.salidaComo).toHaveBeenCalledWith(
      autoriaDelChofer,
      {
        vehiculoId: VEHICULO,
        choferId: CHOFER,
        motivo: "OBRA_PUBLICA",
        destino: "Kini",
        kmSalida: 1010,
        fotoDelOdometro: FOTO,
      },
      "SALIDA_DE_VIAJE_POR_CHOFER",
    );
  });

  it("sin la foto del odometro no verifica el PIN ni guarda", async () => {
    await expect(
      captura.salida(identidad, {
        motivo: "OBRA_PUBLICA",
        destino: "Kini",
        kmSalida: 1010,
        fotoDelOdometro: undefined,
      }),
    ).rejects.toThrow(FotoFaltanteError);
    expect(verificarPin).not.toHaveBeenCalled();
    expect(viajes.salidaComo).not.toHaveBeenCalled();
  });

  it("un PIN equivocado no guarda nada", async () => {
    verificarPin.mockResolvedValue(false);

    await expect(
      captura.carga(identidad, {
        litros: 40,
        km: 1300,
        folio: "T-1",
        fotoDelOdometro: FOTO,
        fotoDelTicket: FOTO,
      }),
    ).rejects.toThrow(PinIncorrectoError);
    expect(combustible.registrarComo).not.toHaveBeenCalled();
  });

  it("la carga pide tambien la foto del ticket", async () => {
    await expect(
      captura.carga(identidad, {
        litros: 40,
        km: 1300,
        folio: "T-1",
        fotoDelOdometro: FOTO,
        fotoDelTicket: undefined,
      }),
    ).rejects.toThrow(FotoFaltanteError);
  });

  it("el regreso cierra el viaje abierto de la unidad", async () => {
    lector.unidad.mockResolvedValue(unidad({ id: VIAJE, kmSalida: 1000 }));
    viajes.regresoComo.mockResolvedValue(VIAJE);

    await captura.regreso(identidad, {
      kmLlegada: 1050,
      fotoDelOdometro: FOTO,
    });

    expect(viajes.regresoComo).toHaveBeenCalledWith(
      autoriaDelChofer,
      { viajeId: VIAJE, kmLlegada: 1050, fotoDelOdometro: FOTO },
      "REGRESO_DE_VIAJE_POR_CHOFER",
    );
  });

  it("sin viaje abierto, el regreso se rechaza; sin unidad, no se encuentra", async () => {
    lector.unidad.mockResolvedValue(unidad(null));
    await expect(
      captura.regreso(identidad, { kmLlegada: 1050, fotoDelOdometro: FOTO }),
    ).rejects.toThrow(SinViajeAbiertoError);

    lector.unidad.mockResolvedValue(null);
    await expect(
      captura.regreso(identidad, { kmLlegada: 1050, fotoDelOdometro: FOTO }),
    ).rejects.toThrow(NoEncontradoError);
  });

  it("la pantalla da la unidad y los choferes con PIN en nombre corto", async () => {
    lector.unidad.mockResolvedValue(unidad(null));
    lector.choferesConPin.mockResolvedValue([
      { id: CHOFER, nombre: "Jorge Canché Pech" },
    ]);

    expect(await captura.pantalla(MOTUL, VEHICULO)).toEqual({
      unidad: unidad(null),
      choferes: [{ id: CHOFER, nombreCorto: "Jorge C." }],
    });
  });

  it("una unidad de baja, de otro municipio o inexistente no tiene pantalla", async () => {
    lector.unidad.mockResolvedValue(null);

    expect(await captura.pantalla(MOTUL, VEHICULO)).toBeNull();
    expect(lector.choferesConPin).not.toHaveBeenCalled();
  });
});
