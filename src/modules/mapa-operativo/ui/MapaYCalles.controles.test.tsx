import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MapaYCalles } from "./MapaYCalles";
import { CAJA, HECHO_DE_REPORTE, marcadorDe } from "./mapaDePrueba";

const html = renderToStaticMarkup(
  <MapaYCalles
    marcadores={[marcadorDe([HECHO_DE_REPORTE], { orden: 1 })]}
    caja={CAJA}
    panel="en-el-mapa"
    pestanas={[]}
    leyenda={null}
    sinUbicar={null}
  />,
);

describe("MapaYCalles, los controles del mapa", () => {
  it("ofrece los tres fondos y arranca con el mapa de calles", () => {
    const grupo =
      /<fieldset[^>]*><legend[^>]*>Fondo del mapa<\/legend>.*?<\/fieldset>/.exec(
        html,
      )?.[0];

    expect(grupo).toBeDefined();
    expect(grupo).toMatch(/aria-pressed="true"[^>]*>Mapa</);
    expect(grupo).toMatch(/aria-pressed="false"[^>]*>Satélite</);
    expect(grupo).toMatch(/aria-pressed="false"[^>]*>Relieve</);
  });

  it("el listado arranca abierto y su boton dice que lo oculta", () => {
    const boton =
      /<button[^>]*aria-controls="listado-del-mapa"[^>]*>.*?<\/button>/.exec(
        html,
      )?.[0];

    expect(boton).toContain('aria-expanded="true"');
    expect(boton).toContain("Ocultar listado");
    expect(html).toMatch(/<section[^>]*id="listado-del-mapa"/);
  });
});
