import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { EstadoDeReporte } from "../domain";

vi.mock("./actions/cambiarEstadoAction", () => ({
  cambiarEstadoAction: "estado-action",
}));
vi.mock("./actions/asignarAreaAction", () => ({
  asignarAreaAction: "area-action",
}));

const { AccionesDeReporte } = await import("./AccionesDeReporte");

/**
 * S5 de `reportes-y-obras-coherentes`: con obras abiertas, el panel no ofrece
 * resolver ni rechazar -el servidor lo rechazaria (S3)- y dice que hacer
 * primero. Lo demas sigue: programar otra obra y asignar el area.
 */
const html = (estadoActual: EstadoDeReporte) =>
  renderToStaticMarkup(
    <AccionesDeReporte
      reporteId="11111111-1111-4111-8111-111111111111"
      estadoActual={estadoActual}
      programarObra={<p>formulario de obra</p>}
      cierreBloqueado
    />,
  );

const AVISO =
  "Para resolver o rechazar este reporte, primero finalice o cancele sus obras abiertas.";

describe("AccionesDeReporte con obras abiertas", () => {
  it("en atencion no ofrece resolver ni rechazar, y explica por que", () => {
    const pagina = html("EN_ATENCION");

    expect(pagina).toContain(AVISO);
    expect(pagina).not.toContain("Marcar resuelto");
    expect(pagina).not.toContain("Rechazar reporte");
  });

  it("programar otra obra y asignar el area siguen disponibles", () => {
    const pagina = html("EN_ATENCION");

    expect(pagina).toContain("Programar obra…");
    expect(pagina).toContain("Asignar área…");
  });

  it("recibido todavia se puede marcar en atencion", () => {
    const pagina = html("RECIBIDO");

    expect(pagina).toMatch(
      /<button class="[^"]*bg-marca[^"]*" type="submit">Marcar en atención<\/button>/,
    );
    expect(pagina).not.toContain("Marcar resuelto");
    expect(pagina).toContain(AVISO);
  });
});
