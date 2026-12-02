import { beforeEach, describe, expect, it, vi } from "vitest";
import { NoEncontradoError } from "@/shared/lib/errores";
import { FolioDeCargaDuplicadoError, KmDeCargaMenorError } from "../../domain";

class Redireccion extends Error {
  constructor(readonly destino: string) {
    super(destino);
  }
}
const composicion = vi.hoisted(() => ({
  controlDeCombustible: { registrar: vi.fn(), anular: vi.fn() },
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

const { registrarCargaAction } = await import("./registrarCargaAction");
const { anularCargaAction } = await import("./anularCargaAction");

const UNIDAD = "33333333-3333-4333-8333-333333333333";
const CARGA = "55555555-5555-4555-8555-555555555555";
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
const carga = {
  vehiculoId: UNIDAD,
  litros: "40.5",
  km: "12900",
  folio: " T-88 ",
};

// `reset` y no `clear`: un `mockRejectedValue` no se filtra al test siguiente.
beforeEach(() => vi.resetAllMocks());

describe("registrar una carga", () => {
  it("guarda con los litros como numero y vuelve al listado", async () => {
    expect(await destinoDe(registrarCargaAction(formulario(carga)))).toBe(
      "/flotilla/combustible?ok=carga-registrada",
    );
    expect(composicion.controlDeCombustible.registrar).toHaveBeenCalledWith(
      { vehiculoId: UNIDAD, litros: 40.5, km: 12_900, folio: "T-88" },
      expect.anything(),
    );
  });

  it("acepta la coma como separador decimal", async () => {
    await destinoDe(
      registrarCargaAction(formulario({ ...carga, litros: "40,25" })),
    );

    expect(
      composicion.controlDeCombustible.registrar.mock.calls[0]?.[0],
    ).toMatchObject({ litros: 40.25 });
  });

  it.each([
    ["litros con tres decimales", { litros: "40.125" }],
    ["litros en cero", { litros: "0" }],
    ["mas de 500 litros", { litros: "501" }],
    ["km en blanco", { km: "" }],
    ["folio en blanco", { folio: "  " }],
  ])("%s vuelve al formulario sin guardar", async (_caso, cambio) => {
    expect(
      await destinoDe(
        registrarCargaAction(formulario({ ...carga, ...cambio })),
      ),
    ).toBe("/flotilla/combustible/carga?error=datos-invalidos");
    expect(composicion.controlDeCombustible.registrar).not.toHaveBeenCalled();
  });

  it.each([
    [new KmDeCargaMenorError(13_000), "km-de-carga-menor"],
    [new FolioDeCargaDuplicadoError(), "folio-duplicado"],
  ])(
    "un rechazo de negocio vuelve al formulario con su codigo",
    async (error, codigo) => {
      composicion.controlDeCombustible.registrar.mockRejectedValue(error);

      expect(await destinoDe(registrarCargaAction(formulario(carga)))).toBe(
        `/flotilla/combustible/carga?error=${codigo}`,
      );
    },
  );
});

describe("anular una carga", () => {
  const ficha = `/flotilla/vehiculos/${UNIDAD}`;
  const anulacion = { cargaId: CARGA, vehiculoId: UNIDAD, confirmar: "si" };

  it("anula y vuelve a la ficha de la unidad", async () => {
    expect(await destinoDe(anularCargaAction(formulario(anulacion)))).toBe(
      `${ficha}?ok=carga-anulada`,
    );
    expect(composicion.controlDeCombustible.anular).toHaveBeenCalledWith(
      CARGA,
      expect.anything(),
    );
  });

  it("sin la casilla no llega al caso de uso", async () => {
    const { confirmar: _sin, ...sinCasilla } = anulacion;

    expect(await destinoDe(anularCargaAction(formulario(sinCasilla)))).toBe(
      `${ficha}?error=anular-sin-confirmar`,
    );
    expect(composicion.controlDeCombustible.anular).not.toHaveBeenCalled();
  });

  it("una carga ya anulada vuelve a la ficha con su mensaje", async () => {
    composicion.controlDeCombustible.anular.mockRejectedValue(
      new NoEncontradoError(),
    );

    expect(await destinoDe(anularCargaAction(formulario(anulacion)))).toBe(
      `${ficha}?error=no-encontrado`,
    );
  });

  it("sin una unidad valida no hay ficha y vuelve al listado", async () => {
    expect(
      await destinoDe(
        anularCargaAction(formulario({ ...anulacion, vehiculoId: "x" })),
      ),
    ).toBe("/flotilla/combustible?error=datos-invalidos");
    expect(composicion.controlDeCombustible.anular).not.toHaveBeenCalled();
  });
});
