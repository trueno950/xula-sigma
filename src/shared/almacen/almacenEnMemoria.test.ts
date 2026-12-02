import { describe, expect, it } from "vitest";
import { crearAlmacenEnMemoria } from "./almacenEnMemoria";

const MOTUL = "11111111-1111-4111-8111-111111111111";
const clave = `${MOTUL}/flotilla/a.jpg`;

describe("almacenEnMemoria", () => {
  it("devuelve lo que guardo", async () => {
    const almacen = crearAlmacenEnMemoria();
    await almacen.guardar(clave, new Uint8Array([3]), "image/jpeg");

    await expect(almacen.leer(MOTUL, clave)).resolves.toEqual(
      new Uint8Array([3]),
    );
    expect(almacen.guardados.get(clave)?.tipo).toBe("image/jpeg");
  });

  it("rechaza leer una clave de otro municipio, igual que R2", async () => {
    const almacen = crearAlmacenEnMemoria();
    await almacen.guardar(clave, new Uint8Array([3]), "image/jpeg");

    await expect(
      almacen.leer("22222222-2222-4222-8222-222222222222", clave),
    ).rejects.toThrow();
  });

  it("una clave que no existe es error, no bytes vacios", async () => {
    await expect(crearAlmacenEnMemoria().leer(MOTUL, clave)).rejects.toThrow();
  });

  it("falla a pedido para probar el camino de error", async () => {
    const almacen = crearAlmacenEnMemoria();
    almacen.fallarEnGuardar();

    await expect(
      almacen.guardar(clave, new Uint8Array([3]), "image/jpeg"),
    ).rejects.toThrow();
  });
});
