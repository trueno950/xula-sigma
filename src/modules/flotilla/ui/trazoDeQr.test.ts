import { create } from "qrcode";
import { describe, expect, it } from "vitest";
import { trazoDeQr } from "./trazoDeQr";

const URL = "https://motul.xula.mx/chofer/66666666-6666-4666-8666-666666666666";

describe("trazo del QR", () => {
  it("dibuja un cuadro por cada modulo oscuro, en la cuadricula del codigo", () => {
    const { modules } = create(URL, { errorCorrectionLevel: "M" });
    let oscuros = 0;
    for (let fila = 0; fila < modules.size; fila++) {
      for (let columna = 0; columna < modules.size; columna++) {
        if (modules.get(fila, columna)) oscuros++;
      }
    }

    const { lado, trazo } = trazoDeQr(URL);

    expect(lado).toBe(modules.size);
    expect(trazo.match(/M/g)?.length).toBe(oscuros);
    // La esquina del patron de busqueda siempre es oscura.
    expect(trazo.startsWith("M0 0h1v1h-1z")).toBe(true);
  });
});
