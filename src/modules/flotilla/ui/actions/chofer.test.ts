import { beforeEach, describe, expect, it, vi } from "vitest";
import { RitmoExcedidoError } from "@/shared/auth/ritmo";
import {
  FotoFaltanteError,
  KmDeSalidaMenorError,
  PinIncorrectoError,
  SinViajeAbiertoError,
} from "../../domain";

class Redireccion extends Error {
  constructor(readonly destino: string) {
    super(destino);
  }
}
const composicion = vi.hoisted(() => ({
  capturaDeChofer: { salida: vi.fn(), regreso: vi.fn(), carga: vi.fn() },
}));
vi.mock("next/navigation", () => ({
  redirect: (destino: string) => {
    throw new Redireccion(destino);
  },
}));
vi.mock("next/headers", () => ({
  headers: async () =>
    new Headers({
      host: "motul.xula.localhost",
      "x-forwarded-for": "189.203.10.7, 10.0.0.1",
    }),
}));
vi.mock("@/shared/tenancy/contexto", () => ({
  exigirAyuntamiento: async () => ({ id: "ayuntamiento-motul" }),
}));
vi.mock("../../composicion", () => composicion);

const { salidaDelChoferAction } = await import("./salidaDelChoferAction");
const { regresoDelChoferAction } = await import("./regresoDelChoferAction");
const { cargaDelChoferAction } = await import("./cargaDelChoferAction");

const VEHICULO = "22222222-2222-4222-8222-222222222222";
const CHOFER = "33333333-3333-4333-8333-333333333333";
const PANTALLA = `/chofer/${VEHICULO}`;
const JPEG = new File([Uint8Array.from([0xff, 0xd8, 0xff])], "f.jpg", {
  type: "image/jpeg",
});

const enviar = (
  accion: (datos: FormData) => Promise<void>,
  campos: Record<string, string | File>,
) => {
  const datos = new FormData();
  for (const [campo, valor] of Object.entries(campos)) datos.set(campo, valor);
  return accion(datos).then(
    () => null,
    (error: unknown) => (error instanceof Redireccion ? error.destino : error),
  );
};
const identidad = { vehiculoId: VEHICULO, choferId: CHOFER, pin: "4815" };
const salida = {
  ...identidad,
  motivo: "OBRA_PUBLICA",
  destino: "Kini",
  kmSalida: "1010",
  fotoDelOdometro: JPEG,
};

beforeEach(() => vi.resetAllMocks());

describe("acciones de la pantalla del chofer", () => {
  it("la salida pasa el tenant del servidor, la IP del cliente y vuelve a la pantalla", async () => {
    composicion.capturaDeChofer.salida.mockResolvedValue("viaje");

    expect(await enviar(salidaDelChoferAction, salida)).toBe(
      `${PANTALLA}?ok=salida-registrada`,
    );
    expect(composicion.capturaDeChofer.salida).toHaveBeenCalledWith(
      {
        ayuntamientoId: "ayuntamiento-motul",
        vehiculoId: VEHICULO,
        choferId: CHOFER,
        pin: "4815",
        ip: "189.203.10.7",
        origen: "http://motul.xula.localhost",
      },
      {
        motivo: "OBRA_PUBLICA",
        destino: "Kini",
        kmSalida: 1010,
        fotoDelOdometro: expect.any(Uint8Array),
      },
    );
  });

  it("un ayuntamientoId mandado a mano no llega al caso de uso", async () => {
    composicion.capturaDeChofer.salida.mockResolvedValue("viaje");

    await enviar(salidaDelChoferAction, { ...salida, ayuntamientoId: "otro" });

    expect(
      composicion.capturaDeChofer.salida.mock.calls[0]?.[0].ayuntamientoId,
    ).toBe("ayuntamiento-motul");
  });

  it("sin elegir nombre vuelve con su mensaje y no llama al caso de uso", async () => {
    const { choferId: _sinChofer, ...sinChofer } = salida;

    expect(await enviar(salidaDelChoferAction, sinChofer)).toBe(
      `${PANTALLA}?error=sin-chofer`,
    );
    expect(composicion.capturaDeChofer.salida).not.toHaveBeenCalled();
  });

  it.each([
    [new PinIncorrectoError(), "pin-incorrecto"],
    [new RitmoExcedidoError("chofer"), "demasiados-intentos"],
    [new FotoFaltanteError("SALIDA"), "falta-foto"],
    [new KmDeSalidaMenorError(1000), "km-de-salida-menor"],
  ])("%s vuelve a la pantalla con %s", async (error, codigo) => {
    composicion.capturaDeChofer.salida.mockRejectedValue(error);

    expect(await enviar(salidaDelChoferAction, salida)).toBe(
      `${PANTALLA}?error=${codigo}`,
    );
  });

  it("el regreso sin viaje abierto lo dice", async () => {
    composicion.capturaDeChofer.regreso.mockRejectedValue(
      new SinViajeAbiertoError(),
    );

    expect(
      await enviar(regresoDelChoferAction, {
        ...identidad,
        kmLlegada: "1050",
        fotoDelOdometro: JPEG,
      }),
    ).toBe(`${PANTALLA}?error=sin-viaje-abierto`);
  });

  it("la carga sin foto del ticket pide la del ticket", async () => {
    composicion.capturaDeChofer.carga.mockRejectedValue(
      new FotoFaltanteError("TICKET_DE_CARGA"),
    );

    expect(
      await enviar(cargaDelChoferAction, {
        ...identidad,
        litros: "40,5",
        km: "1300",
        folio: "T-1",
        fotoDelOdometro: JPEG,
      }),
    ).toBe(`${PANTALLA}?error=falta-foto-ticket`);
    expect(composicion.capturaDeChofer.carga.mock.calls[0]?.[1]).toMatchObject({
      litros: 40.5,
      km: 1300,
      folio: "T-1",
      fotoDelTicket: undefined,
    });
  });

  it("sin una unidad valida no hay pantalla a la cual volver", async () => {
    expect(
      await enviar(salidaDelChoferAction, { ...salida, vehiculoId: "x" }),
    ).toBe("/chofer?error=datos-invalidos");
  });
});
