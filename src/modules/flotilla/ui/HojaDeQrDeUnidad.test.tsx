import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { HojaDeQrDeUnidad } from "./HojaDeQrDeUnidad";

describe("hoja del QR de la unidad", () => {
  it("lleva el QR, el numero de la unidad, los pasos y la direccion escrita", () => {
    const url =
      "https://motul.xula.mx/chofer/66666666-6666-4666-8666-666666666666";
    const html = renderToStaticMarkup(
      <HojaDeQrDeUnidad url={url} numeroEconomico="P-01" />,
    );

    expect(html).toContain("<svg");
    expect(html).toContain('aria-label="Código QR de la unidad P-01"');
    expect(html).toContain("P-01");
    expect(html).toContain("Toque su nombre");
    expect(html).toContain(url);
  });
});
