import { describe, expect, it } from "vitest";
import { BYTES_MAXIMOS_DE_FOTO, revisarFoto } from "./imagen";

const JPEG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10]);
const PNG = Uint8Array.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0,
]);

describe("revisarFoto", () => {
  it("reconoce un JPEG por su firma, no por el nombre", () => {
    expect(revisarFoto(JPEG)).toEqual({
      ok: true,
      tipo: "image/jpeg",
      extension: "jpg",
    });
  });

  it("reconoce un PNG", () => {
    expect(revisarFoto(PNG)).toEqual({
      ok: true,
      tipo: "image/png",
      extension: "png",
    });
  });

  it("rechaza un archivo vacio", () => {
    expect(revisarFoto(new Uint8Array())).toEqual({
      ok: false,
      motivo: "VACIA",
    });
  });

  it("rechaza lo que no es JPEG ni PNG", () => {
    expect(revisarFoto(new TextEncoder().encode("%PDF-1.7"))).toEqual({
      ok: false,
      motivo: "NO_ES_IMAGEN",
    });
  });

  it("rechaza una foto de mas de 8 MB aunque la firma sea buena", () => {
    const grande = new Uint8Array(BYTES_MAXIMOS_DE_FOTO + 1);
    grande.set(JPEG);
    expect(revisarFoto(grande)).toEqual({
      ok: false,
      motivo: "DEMASIADO_GRANDE",
    });
  });

  it("acepta exactamente 8 MB", () => {
    const justa = new Uint8Array(BYTES_MAXIMOS_DE_FOTO);
    justa.set(JPEG);
    expect(revisarFoto(justa)).toMatchObject({ ok: true });
  });
});
