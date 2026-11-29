import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MapaOperativo } from "./MapaOperativo";
import {
  HECHO_DE_REPORTE,
  mapaDe,
  marcadorDe,
  textoPlano,
} from "./mapaDePrueba";

const render = (filtros = {}) =>
  renderToStaticMarkup(
    <MapaOperativo
      panel="en-el-mapa"
      filtros={filtros}
      mapa={mapaDe({ marcadores: [marcadorDe([HECHO_DE_REPORTE])] })}
    />,
  );

describe("MapaOperativo: capas (S11)", () => {
  it("la barra ofrece las capas «Mostrar» y «Solo atrasados» con lo puesto (S11)", () => {
    const html = render({
      recurso: "INTERVENCION",
      soloAtrasados: true,
    });

    expect(html).toContain('name="recurso"');
    expect(html).toMatch(
      /<option value="INTERVENCION" selected="">Solo obras<\/option>/,
    );
    const casilla = html.match(/<input[^>]*name="atrasados"[^>]*>/)?.[0];
    expect(casilla).toContain('value="1"');
    expect(casilla).toContain('checked=""');
    expect(textoPlano(html)).toContain("Solo atrasados");
  });

  it("sin capas puestas, «Mostrar» queda en Todo y la casilla sin marcar", () => {
    const html = render();
    const casilla = html.match(/<input[^>]*name="atrasados"[^>]*>/)?.[0];

    expect(casilla).not.toContain("checked");
    expect(html).toContain("Todo");
  });
});
