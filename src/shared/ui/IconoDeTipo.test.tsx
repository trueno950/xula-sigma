import { Barricade } from "@phosphor-icons/react/ssr";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { IconoDeTipo } from "./IconoDeTipo";

const trazosDe = (html: string): string[] =>
  [...html.matchAll(/<path d="([^"]+)"/g)].map(([, trazo = ""]) => trazo);

describe("IconoDeTipo", () => {
  it("el bache se dibuja con la barricada de Phosphor", () => {
    const barricada = trazosDe(
      renderToStaticMarkup(<Barricade weight="fill" />),
    );

    expect(
      trazosDe(renderToStaticMarkup(<IconoDeTipo tipo="BACHE" />)),
    ).toEqual(barricada);
  });

  // El tipo siempre va escrito al lado: el icono acompaña, no informa solo.
  it("el lector de pantalla no lo lee", () => {
    const html = renderToStaticMarkup(<IconoDeTipo tipo="FUGA" />);

    expect(html).toContain('aria-hidden="true"');
  });
});
