import { beforeEach, describe, expect, it, vi } from "vitest";
import { NoEncontradoError } from "@/shared/lib/errores";
import { PinInvalidoError } from "../../domain";

class Redireccion extends Error {
  constructor(readonly destino: string) {
    super(destino);
  }
}
const composicion = vi.hoisted(() => ({
  gestionDeChoferes: { asignarPin: vi.fn() },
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

const { asignarPinAction } = await import("./asignarPinAction");

const UUID = "33333333-3333-4333-8333-333333333333";
const FORMULARIO = `/flotilla/choferes/${UUID}/corregir`;
const enviar = (campos: Record<string, string>) => {
  const datos = new FormData();
  for (const [campo, valor] of Object.entries(campos)) datos.set(campo, valor);
  return asignarPinAction(datos).then(
    () => null,
    (error: unknown) => (error instanceof Redireccion ? error.destino : error),
  );
};

beforeEach(() => vi.resetAllMocks());

describe("asignar PIN", () => {
  it("asigna el PIN y vuelve al listado con su confirmacion", async () => {
    composicion.gestionDeChoferes.asignarPin.mockResolvedValue(UUID);

    expect(await enviar({ choferId: UUID, pin: "4815" })).toBe(
      "/flotilla/choferes?ok=pin-asignado",
    );
    expect(composicion.gestionDeChoferes.asignarPin).toHaveBeenCalledWith(
      UUID,
      "4815",
      expect.anything(),
    );
  });

  it.each([
    ["FORMATO", "pin-invalido"],
    ["TRIVIAL", "pin-facil"],
  ] as const)(
    "un PIN rechazado por %s vuelve al formulario con %s",
    async (motivo, codigo) => {
      composicion.gestionDeChoferes.asignarPin.mockRejectedValue(
        new PinInvalidoError(motivo),
      );

      expect(await enviar({ choferId: UUID, pin: "12" })).toBe(
        `${FORMULARIO}?error=${codigo}`,
      );
    },
  );

  it("un chofer que ya no esta activo cae al listado", async () => {
    composicion.gestionDeChoferes.asignarPin.mockRejectedValue(
      new NoEncontradoError(),
    );

    expect(await enviar({ choferId: UUID, pin: "4815" })).toBe(
      "/flotilla/choferes?error=no-encontrado",
    );
  });

  it("sin un id valido no llama al caso de uso", async () => {
    expect(await enviar({ choferId: "x", pin: "4815" })).toBe(
      "/flotilla/choferes?error=datos-invalidos",
    );
    expect(composicion.gestionDeChoferes.asignarPin).not.toHaveBeenCalled();
  });
});
