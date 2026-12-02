import { beforeEach, describe, expect, it, vi } from "vitest";
import { NoEncontradoError } from "@/shared/lib/errores";
import { NumeroEconomicoDuplicadoError } from "../../domain";

class Redireccion extends Error {
  constructor(readonly destino: string) {
    super(destino);
  }
}
const composicion = vi.hoisted(() => ({
  gestionDeVehiculos: { corregir: vi.fn() },
  gestionDeChoferes: { corregir: vi.fn() },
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

const { corregirVehiculoAction } = await import("./corregirVehiculoAction");
const { corregirChoferAction } = await import("./corregirChoferAction");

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
// Ver `acciones.test.ts`: `reset` para que un rechazo no se filtre.
beforeEach(() => vi.resetAllMocks());

describe("correccion", () => {
  const { odometroInicial: _sinOdometro, ...correccion } = vehiculo;

  it("corrige la unidad con placas en mayusculas y vuelve a su ficha", async () => {
    composicion.gestionDeVehiculos.corregir.mockResolvedValue(UUID);

    expect(
      await destinoDe(
        corregirVehiculoAction(formulario({ ...correccion, vehiculoId: UUID })),
      ),
    ).toBe(`/flotilla/vehiculos/${UUID}?ok=vehiculo-corregido`);
    expect(composicion.gestionDeVehiculos.corregir).toHaveBeenCalledWith(
      UUID,
      { ...correccion, placas: "YUC-123" },
      expect.anything(),
    );
  });

  it("un odometro mandado a mano no llega al caso de uso", async () => {
    composicion.gestionDeVehiculos.corregir.mockResolvedValue(UUID);

    await destinoDe(
      corregirVehiculoAction(formulario({ ...vehiculo, vehiculoId: UUID })),
    );

    expect(
      composicion.gestionDeVehiculos.corregir.mock.calls[0]?.[1],
    ).not.toHaveProperty("odometroInicial");
  });

  it("un rechazo vuelve al formulario de correccion", async () => {
    composicion.gestionDeVehiculos.corregir.mockRejectedValue(
      new NumeroEconomicoDuplicadoError(),
    );

    expect(
      await destinoDe(
        corregirVehiculoAction(formulario({ ...correccion, vehiculoId: UUID })),
      ),
    ).toBe(`/flotilla/vehiculos/${UUID}/corregir?error=numero-duplicado`);
  });

  it.each([
    [
      "datos invalidos",
      { ...correccion, tipo: "AVION", vehiculoId: UUID },
      `/flotilla/vehiculos/${UUID}/corregir?error=datos-invalidos`,
    ],
    [
      "un id que no es uuid",
      { ...correccion, vehiculoId: "x" },
      "/flotilla/vehiculos?error=datos-invalidos",
    ],
  ])(
    "vehiculo con %s no llega al caso de uso",
    async (_caso, campos, destino) => {
      expect(await destinoDe(corregirVehiculoAction(formulario(campos)))).toBe(
        destino,
      );
      expect(composicion.gestionDeVehiculos.corregir).not.toHaveBeenCalled();
    },
  );

  it("corrige al chofer, quita la licencia en blanco y vuelve al listado", async () => {
    composicion.gestionDeChoferes.corregir.mockResolvedValue(UUID);

    expect(
      await destinoDe(
        corregirChoferAction(
          formulario({
            choferId: UUID,
            nombre: " Jose Can ",
            licenciaVence: "",
          }),
        ),
      ),
    ).toBe("/flotilla/choferes?ok=chofer-corregido");
    expect(composicion.gestionDeChoferes.corregir).toHaveBeenCalledWith(
      UUID,
      { nombre: "Jose Can", licenciaVence: null },
      expect.anything(),
    );
  });

  it("un chofer con datos invalidos vuelve a su formulario", async () => {
    expect(
      await destinoDe(
        corregirChoferAction(
          formulario({ choferId: UUID, nombre: "J", licenciaVence: "" }),
        ),
      ),
    ).toBe(`/flotilla/choferes/${UUID}/corregir?error=datos-invalidos`);
    expect(composicion.gestionDeChoferes.corregir).not.toHaveBeenCalled();
  });
});

describe("correccion de un registro que ya no existe", () => {
  it.each([
    {
      caso: "la unidad",
      enviar: () =>
        corregirVehiculoAction(
          formulario({
            vehiculoId: UUID,
            numeroEconomico: "P-03",
            placas: "YUC-1",
            descripcion: "Nissan",
            tipo: "CAMIONETA",
          }),
        ),
      corregir: composicion.gestionDeVehiculos.corregir,
      destino: "/flotilla/vehiculos?error=no-encontrado",
    },
    {
      caso: "el chofer",
      enviar: () =>
        corregirChoferAction(
          formulario({ choferId: UUID, nombre: "Jose Can", licenciaVence: "" }),
        ),
      corregir: composicion.gestionDeChoferes.corregir,
      destino: "/flotilla/choferes?error=no-encontrado",
    },
  ])(
    "$caso que se dio de baja mientras se corregia vuelve al listado con su mensaje",
    async ({ enviar, corregir, destino }) => {
      corregir.mockRejectedValue(new NoEncontradoError());

      expect(await destinoDe(enviar())).toBe(destino);
    },
  );

  it("un chofer con un id que no es uuid vuelve al listado", async () => {
    expect(
      await destinoDe(
        corregirChoferAction(
          formulario({ choferId: "x", nombre: "Jose Can", licenciaVence: "" }),
        ),
      ),
    ).toBe("/flotilla/choferes?error=datos-invalidos");
    expect(composicion.gestionDeChoferes.corregir).not.toHaveBeenCalled();
  });
});
