import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ObraDeReporte } from "../application/obrasDeReporte";
import { comoIntervencionId } from "../domain";
import { ListaDeObrasDelReporte } from "./ListaDeObrasDelReporte";

/**
 * S5 de `reportes-y-obras-coherentes`: el detalle del reporte lista sus obras
 * con su estado, para que se vea que trabajo hay y en que va sin abrir cada
 * una.
 */
const obra = (
  id: string,
  tipo: ObraDeReporte["tipo"],
  estado: ObraDeReporte["estado"],
): ObraDeReporte => ({
  id: comoIntervencionId(id),
  tipo,
  estado,
  fechaDeOcurrencia: "2026-11-20",
});

const BACHEO = "33333333-3333-4333-8333-333333333333";
const ALUMBRADO = "44444444-4444-4444-8444-444444444444";

describe("ListaDeObrasDelReporte", () => {
  it("nombra cada obra por su tipo, con su fecha, su estado y su enlace", () => {
    const html = renderToStaticMarkup(
      <ListaDeObrasDelReporte
        obras={[
          obra(BACHEO, "BACHE", "EN_EJECUCION"),
          obra(ALUMBRADO, "ALUMBRADO", "CANCELADA"),
        ]}
      />,
    );

    expect(html).toContain("Obras de este reporte");
    expect(html).toContain("Bache");
    expect(html).toContain("En ejecución");
    expect(html).toContain("Alumbrado");
    expect(html).toContain("Cancelada");
    expect(html).toContain(`href="/intervenciones/${BACHEO}"`);
    expect(html).toContain(`href="/intervenciones/${ALUMBRADO}"`);
    expect(html).toContain("20 nov 2026");
  });

  it("sin obras no pinta nada", () => {
    expect(renderToStaticMarkup(<ListaDeObrasDelReporte obras={[]} />)).toBe(
      "",
    );
  });
});
