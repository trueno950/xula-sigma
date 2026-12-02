import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FiltrosDeViajes } from "./FiltrosDeViajes";

describe("filtros del historial", () => {
  it("envia por GET a /flotilla con los nombres que lee la pagina", () => {
    const html = renderToStaticMarkup(
      <FiltrosDeViajes
        filtros={{ estado: "abiertos" }}
        vehiculos={[]}
        choferes={[]}
      />,
    );

    expect(html).toContain('method="get"');
    expect(html).toContain('action="/flotilla"');
    for (const campo of [
      "vehiculoId",
      "choferId",
      "estado",
      "desde",
      "hasta",
    ]) {
      expect(html).toContain(`name="${campo}"`);
    }
  });
});
