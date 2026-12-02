import { beforeEach, describe, expect, it, vi } from "vitest";
import { NumeroEconomicoDuplicadoError } from "../../domain";

class Redireccion extends Error {
  constructor(readonly destino: string) {
    super(destino);
  }
}
const composicion = vi.hoisted(() => ({
  gestionDeVehiculos: { alta: vi.fn(), darDeBaja: vi.fn() },
  gestionDeChoferes: { alta: vi.fn(), darDeBaja: vi.fn() },
  bitacoraDeViajes: { salida: vi.fn(), regreso: vi.fn() },
}));
vi.mock("next/navigation", () => ({
  redirect: (destino: string) => {
    throw new Redireccion(destino);
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/shared/auth", () => ({
  contextoActual: async () => ({ usuario: { rol: "ADMIN_MUNICIPAL" } }),
}));
vi.mock("../../composicion", () => composicion);

const { altaDeVehiculoAction } = await import("./altaDeVehiculoAction");
const { altaDeChoferAction } = await import("./altaDeChoferAction");
const { darDeBajaVehiculoAction } = await import("./darDeBajaVehiculoAction");
const { registrarSalidaAction } = await import("./registrarSalidaAction");
const { registrarRegresoAction } = await import("./registrarRegresoAction");

const UUID = "33333333-3333-4333-8333-333333333333";
const formulario = (campos: Record<string, string>) => {
  const datos = new FormData();
  for (const [campo, valor] of Object.entries(campos)) datos.set(campo, valor);
  return datos;
};
const destinoDe = (envio: Promise<void>) =>
  envio.then(
    () => null,
    (error: unknown) => (error instanceof Redireccion ? error.destino : error),
  );

const vehiculo = {
  numeroEconomico: "P-03",
  placas: "yuc-123",
  descripcion: "Nissan NP300",
  tipo: "CAMIONETA",
  odometroInicial: "12480",
};
const salida = {
  vehiculoId: UUID,
  choferId: UUID,
  motivo: "OBRA_PUBLICA",
  destino: "Kini",
  kmSalida: "12500",
};

// `reset` y no `clear`: un `mockRejectedValue` no se filtra al test siguiente.
beforeEach(() => vi.resetAllMocks());

describe("acciones de flotilla", () => {
  it.each([
    [
      "el odometro inicial",
      () =>
        altaDeVehiculoAction(formulario({ ...vehiculo, odometroInicial: "" })),
      "/flotilla/vehiculos/alta",
    ],
    [
      "el km de salida",
      () => registrarSalidaAction(formulario({ ...salida, kmSalida: "  " })),
      "/flotilla/salida",
    ],
    [
      "el km de llegada",
      () =>
        registrarRegresoAction(formulario({ viajeId: UUID, kmLlegada: "" })),
      `/flotilla/viajes/${UUID}/regreso`,
    ],
  ])(
    "%s en blanco es un dato invalido, no un cero",
    async (_campo, enviar, formularioDeVuelta) => {
      expect(await destinoDe(enviar())).toBe(
        `${formularioDeVuelta}?error=datos-invalidos`,
      );
      expect(composicion.gestionDeVehiculos.alta).not.toHaveBeenCalled();
      expect(composicion.bitacoraDeViajes.salida).not.toHaveBeenCalled();
      expect(composicion.bitacoraDeViajes.regreso).not.toHaveBeenCalled();
    },
  );

  it("el alta guarda las placas en mayusculas y vuelve al listado", async () => {
    expect(await destinoDe(altaDeVehiculoAction(formulario(vehiculo)))).toBe(
      "/flotilla/vehiculos?ok=vehiculo-registrado",
    );
    expect(composicion.gestionDeVehiculos.alta).toHaveBeenCalledWith(
      expect.objectContaining({ placas: "YUC-123", odometroInicial: 12480 }),
      expect.anything(),
    );
  });

  it("un numero economico repetido vuelve al formulario de alta", async () => {
    composicion.gestionDeVehiculos.alta.mockRejectedValue(
      new NumeroEconomicoDuplicadoError(),
    );

    expect(await destinoDe(altaDeVehiculoAction(formulario(vehiculo)))).toBe(
      "/flotilla/vehiculos/alta?error=numero-duplicado",
    );
  });

  it("un chofer rechazado vuelve a su formulario de alta", async () => {
    composicion.gestionDeChoferes.alta.mockRejectedValue(new Error("caida"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(
      await destinoDe(
        altaDeChoferAction(
          formulario({ nombre: "Jose Can", licenciaVence: "" }),
        ),
      ),
    ).toBe("/flotilla/choferes/alta?error=generico");
    expect(composicion.gestionDeChoferes.alta).toHaveBeenCalledWith(
      { nombre: "Jose Can", licenciaVence: null },
      expect.anything(),
    );
  });

  it("la baja sin la casilla no llega al caso de uso", async () => {
    expect(
      await destinoDe(
        darDeBajaVehiculoAction(formulario({ vehiculoId: UUID })),
      ),
    ).toBe("/flotilla/vehiculos?error=sin-confirmar");
    expect(composicion.gestionDeVehiculos.darDeBaja).not.toHaveBeenCalled();
  });

  it("un regreso sin id valido no tiene formulario al que volver", async () => {
    expect(
      await destinoDe(
        registrarRegresoAction(formulario({ viajeId: "x", kmLlegada: "10" })),
      ),
    ).toBe("/flotilla?error=datos-invalidos");
  });
});
