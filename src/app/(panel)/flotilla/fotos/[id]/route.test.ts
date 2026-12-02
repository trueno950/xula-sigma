import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ContextoActual } from "@/shared/auth/contexto";

const leerCabeceras = vi.hoisted(() => vi.fn());
const contextoActualMock = vi.hoisted(() => vi.fn());
const leerFoto = vi.hoisted(() => vi.fn());
const notFoundMock = vi.hoisted(() =>
  vi.fn(() => {
    throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
  }),
);

vi.mock("next/headers", () => ({ headers: leerCabeceras }));
vi.mock("next/navigation", () => ({ notFound: notFoundMock }));
vi.mock("@/shared/auth", () => ({ contextoActual: contextoActualMock }));
vi.mock("@/shared/tenancy/contexto", () => ({
  exigirAyuntamiento: vi.fn().mockResolvedValue({}),
}));
vi.mock("@/modules/flotilla", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/modules/flotilla")>();
  return {
    comoFotoId: real.comoFotoId,
    fotosDeFlotilla: { leer: leerFoto },
  };
});

const { GET } = await import("./route");

const contexto: ContextoActual = {
  ayuntamientoId: "motul" as ContextoActual["ayuntamientoId"],
  usuario: { id: "usuario-1", rol: "CONSULTA" },
  origen: "web",
};
const FOTO = "66666666-6666-4666-8666-666666666666";
const pedir = (id: string) =>
  GET(new Request(`http://motul.xula.localhost/flotilla/fotos/${id}`), {
    params: Promise.resolve({ id }),
  });

beforeEach(() => {
  vi.clearAllMocks();
  leerCabeceras.mockResolvedValue({ get: () => "ayuntamiento" });
  contextoActualMock.mockResolvedValue(contexto);
});

describe("GET /flotilla/fotos/[id]", () => {
  it("entrega la foto con su tipo y sin guardarla en caches compartidos", async () => {
    leerFoto.mockResolvedValue({
      bytes: new Uint8Array([1, 2]),
      tipo: "image/png",
    });

    const respuesta = await pedir(FOTO);

    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get("content-type")).toBe("image/png");
    expect(respuesta.headers.get("cache-control")).toBe(
      "private, max-age=3600",
    );
    expect(new Uint8Array(await respuesta.arrayBuffer())).toEqual(
      new Uint8Array([1, 2]),
    );
    expect(leerFoto).toHaveBeenCalledWith(FOTO, contexto);
  });

  it("sin sesion es 401 y no lee nada", async () => {
    contextoActualMock.mockResolvedValue(null);

    expect((await pedir(FOTO)).status).toBe(401);
    expect(leerFoto).not.toHaveBeenCalled();
  });

  it("una foto de otro municipio o inexistente es 404", async () => {
    leerFoto.mockResolvedValue(null);

    expect((await pedir(FOTO)).status).toBe(404);
  });

  it("un id que no es uuid es 404 sin preguntar", async () => {
    expect((await pedir("x")).status).toBe(404);
    expect(leerFoto).not.toHaveBeenCalled();
  });

  it("si el almacen falla es 500 sin detalles", async () => {
    leerFoto.mockRejectedValue(new Error("R2 caido: clave 11/flotilla/a.jpg"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const respuesta = await pedir(FOTO);

    expect(respuesta.status).toBe(500);
    expect(await respuesta.text()).toBe("");
  });
});
