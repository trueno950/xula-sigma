import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { FotoId } from "../domain";
import { EnlacesDeFotos } from "./EnlacesDeFotos";

const ID = "66666666-6666-4666-8666-666666666666" as FotoId;

describe("EnlacesDeFotos", () => {
  it("enlaza cada foto a su ruta del servidor, en otra pestaña, nombrando el momento", () => {
    const html = renderToStaticMarkup(
      <EnlacesDeFotos fotos={[{ id: ID, momento: "TICKET_DE_CARGA" }]} />,
    );

    expect(html).toContain(`href="/flotilla/fotos/${ID}"`);
    expect(html).toContain('target="_blank"');
    expect(html).toContain('aria-label="Ver foto: Ticket"');
  });

  it("sin fotos lo dice con texto", () => {
    expect(renderToStaticMarkup(<EnlacesDeFotos fotos={[]} />)).toContain(
      "Sin foto",
    );
  });
});

describe("EvidenciaDeCaptura", () => {
  it("marca lo que capturo el chofer desde el QR", async () => {
    const { EvidenciaDeCaptura } = await import("./EnlacesDeFotos");

    expect(
      renderToStaticMarkup(
        <EvidenciaDeCaptura fotos={[]} capturadoPorChofer={true} />,
      ),
    ).toContain("Capturado por el chofer");
    expect(
      renderToStaticMarkup(
        <EvidenciaDeCaptura fotos={[]} capturadoPorChofer={false} />,
      ),
    ).not.toContain("Capturado por el chofer");
  });
});
