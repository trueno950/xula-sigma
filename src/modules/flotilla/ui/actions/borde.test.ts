import { beforeEach, describe, expect, it, vi } from "vitest";
import { KmDeLlegadaMenorError } from "../../domain";

class Redireccion extends Error {
  constructor(readonly destino: string) {
    super(destino);
  }
}
const contextoActualMock = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({
  redirect: (destino: string) => {
    throw new Redireccion(destino);
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/shared/auth", () => ({ contextoActual: contextoActualMock }));

const { ejecutar } = await import("./borde");

const destinoDe = (promesa: Promise<unknown>) =>
  promesa.then(
    () => null,
    (error: unknown) => (error instanceof Redireccion ? error.destino : error),
  );

beforeEach(() => {
  contextoActualMock.mockResolvedValue({ usuario: { rol: "OPERADOR" } });
});

describe("borde de las acciones de flotilla", () => {
  it("el exito vuelve a la ruta con su confirmacion", async () => {
    const destino = await destinoDe(
      ejecutar({
        ruta: "/flotilla",
        ok: "regreso-registrado",
        trabajo: async () => {},
      }),
    );

    expect(destino).toBe("/flotilla?ok=regreso-registrado");
  });

  it("el rechazo vuelve al formulario con el codigo, no con el texto", async () => {
    const destino = await destinoDe(
      ejecutar({
        ruta: "/flotilla",
        ok: "regreso-registrado",
        rutaDeError: "/flotilla/viajes/v1/regreso",
        trabajo: async () => {
          throw new KmDeLlegadaMenorError();
        },
      }),
    );

    expect(destino).toBe(
      "/flotilla/viajes/v1/regreso?error=km-de-llegada-menor",
    );
  });

  it("sin sesion no ejecuta nada", async () => {
    contextoActualMock.mockResolvedValue(null);
    const trabajo = vi.fn();

    const destino = await destinoDe(
      ejecutar({ ruta: "/flotilla", ok: "salida-registrada", trabajo }),
    );

    expect(destino).toBe("/acceso");
    expect(trabajo).not.toHaveBeenCalled();
  });
});
