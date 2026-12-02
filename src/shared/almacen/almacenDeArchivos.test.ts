import { afterEach, describe, expect, it, vi } from "vitest";
import { almacenDeArchivos } from "./almacenDeArchivos";
import { almacenR2Privado } from "./almacenR2Privado";

afterEach(() => vi.unstubAllEnvs());

describe("almacenDeArchivos", () => {
  it("por omision es R2", () => {
    vi.stubEnv("XULA_ALMACEN_EN_MEMORIA", "");
    expect(almacenDeArchivos()).toBe(almacenR2Privado);
  });

  it("con XULA_ALMACEN_EN_MEMORIA=1 es uno en memoria, el mismo en cada llamada", async () => {
    vi.stubEnv("XULA_ALMACEN_EN_MEMORIA", "1");
    const clave = "11111111-1111-4111-8111-111111111111/flotilla/a.jpg";
    await almacenDeArchivos().guardar(clave, new Uint8Array([9]), "image/jpeg");

    expect(almacenDeArchivos()).not.toBe(almacenR2Privado);
    await expect(
      almacenDeArchivos().leer("11111111-1111-4111-8111-111111111111", clave),
    ).resolves.toEqual(new Uint8Array([9]));
  });
});
