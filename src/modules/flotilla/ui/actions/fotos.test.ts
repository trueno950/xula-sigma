import { beforeEach, describe, expect, it, vi } from "vitest";
import { FotoInvalidaError, FotoNoGuardadaError } from "../../domain";

class Redireccion extends Error {
  constructor(readonly destino: string) {
    super(destino);
  }
}
const composicion = vi.hoisted(() => ({
  bitacoraDeViajes: { salida: vi.fn(), regreso: vi.fn() },
  controlDeCombustible: { registrar: vi.fn() },
}));
vi.mock("next/navigation", () => ({
  redirect: (destino: string) => {
    throw new Redireccion(destino);
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/shared/auth", () => ({
  contextoActual: async () => ({ usuario: { rol: "OPERADOR" } }),
}));
vi.mock("../../composicion", () => composicion);

const { registrarSalidaAction } = await import("./registrarSalidaAction");
const { registrarRegresoAction } = await import("./registrarRegresoAction");
const { registrarCargaAction } = await import("./registrarCargaAction");

const UNIDAD = "33333333-3333-4333-8333-333333333333";
const JPEG: Uint8Array<ArrayBuffer> = Uint8Array.from([0xff, 0xd8, 0xff, 1]);
const formulario = (campos: Record<string, string | File>) => {
  const datos = new FormData();
  for (const [campo, valor] of Object.entries(campos)) datos.set(campo, valor);
  return datos;
};
const archivo = (bytes: Uint8Array<ArrayBuffer>, nombre = "odometro.jpg") =>
  new File([Uint8Array.from(bytes)], nombre, { type: "image/jpeg" });
/** Lo que manda el navegador cuando el campo de archivo queda vacio. */
const sinArchivo = () => new File([], "", { type: "application/octet-stream" });
const destinoDe = (envio: Promise<void>) =>
  envio.then(
    () => null,
    (error: unknown) => (error instanceof Redireccion ? error.destino : error),
  );
const salida = {
  vehiculoId: UNIDAD,
  choferId: "44444444-4444-4444-8444-444444444444",
  motivo: "OBRA_PUBLICA",
  destino: "Kini",
  kmSalida: "1000",
};

beforeEach(() => vi.resetAllMocks());

describe("las fotos en las acciones del palacio", () => {
  it("la salida manda los bytes de la foto al caso de uso", async () => {
    await destinoDe(
      registrarSalidaAction(
        formulario({ ...salida, fotoDelOdometro: archivo(JPEG) }),
      ),
    );

    expect(
      composicion.bitacoraDeViajes.salida.mock.calls[0]?.[0].fotoDelOdometro,
    ).toEqual(JPEG);
  });

  it("un campo de foto vacio es una salida sin foto, no una foto rota", async () => {
    await destinoDe(
      registrarSalidaAction(
        formulario({ ...salida, fotoDelOdometro: sinArchivo() }),
      ),
    );

    expect(
      composicion.bitacoraDeViajes.salida.mock.calls[0]?.[0].fotoDelOdometro,
    ).toBeUndefined();
  });

  it("una foto demasiado pesada vuelve al formulario con su mensaje", async () => {
    composicion.bitacoraDeViajes.salida.mockRejectedValue(
      new FotoInvalidaError("DEMASIADO_GRANDE"),
    );

    expect(await destinoDe(registrarSalidaAction(formulario(salida)))).toBe(
      "/flotilla/salida?error=foto-muy-pesada",
    );
  });

  it("una foto que no es imagen y un almacen caido tienen cada uno su mensaje", async () => {
    composicion.bitacoraDeViajes.salida.mockRejectedValueOnce(
      new FotoInvalidaError("NO_ES_IMAGEN"),
    );
    composicion.bitacoraDeViajes.salida.mockRejectedValueOnce(
      new FotoNoGuardadaError(),
    );

    expect(await destinoDe(registrarSalidaAction(formulario(salida)))).toBe(
      "/flotilla/salida?error=foto-no-es-imagen",
    );
    expect(await destinoDe(registrarSalidaAction(formulario(salida)))).toBe(
      "/flotilla/salida?error=foto-no-guardada",
    );
  });

  it("el regreso manda su foto", async () => {
    const viajeId = "55555555-5555-4555-8555-555555555555";
    await destinoDe(
      registrarRegresoAction(
        formulario({
          viajeId,
          kmLlegada: "1100",
          fotoDelOdometro: archivo(JPEG),
        }),
      ),
    );

    expect(
      composicion.bitacoraDeViajes.regreso.mock.calls[0]?.[0],
    ).toMatchObject({
      viajeId,
      fotoDelOdometro: JPEG,
    });
  });

  it("la carga manda las dos fotos", async () => {
    await destinoDe(
      registrarCargaAction(
        formulario({
          vehiculoId: UNIDAD,
          litros: "40",
          km: "1300",
          folio: "T-1",
          fotoDelOdometro: archivo(JPEG),
          fotoDelTicket: archivo(JPEG, "ticket.jpg"),
        }),
      ),
    );

    expect(
      composicion.controlDeCombustible.registrar.mock.calls[0]?.[0],
    ).toMatchObject({
      fotoDelOdometro: JPEG,
      fotoDelTicket: JPEG,
    });
  });
});
