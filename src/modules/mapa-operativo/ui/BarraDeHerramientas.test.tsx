import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BarraDeHerramientas } from "./BarraDeHerramientas";
import { CAPAS_INICIALES } from "./mapaLeaflet";
import { PanelDeMedida } from "./PanelDeMedida";

const nada = () => {};

const barra = (cambios: { pantallaCompleta?: boolean; midiendo?: boolean }) =>
  renderToStaticMarkup(
    <BarraDeHerramientas
      pantallaCompleta={cambios.pantallaCompleta ?? false}
      onPantallaCompleta={nada}
      onUbicar={nada}
      midiendo={cambios.midiendo ?? false}
      onMedir={nada}
      onImprimir={nada}
      capas={CAPAS_INICIALES}
      onCapas={nada}
    />,
  );

const botonDe = (html: string, etiqueta: string) =>
  new RegExp(`<button[^>]*aria-label="${etiqueta}"[^>]*>`).exec(html)?.[0];

describe("BarraDeHerramientas", () => {
  it.each([
    "Pantalla completa",
    "Mi ubicación",
    "Medir distancia y área",
    "Imprimir el mapa",
  ])("ofrece «%s» con su nombre visible al pasar el puntero", (etiqueta) => {
    expect(botonDe(barra({}), etiqueta)).toContain(`title="${etiqueta}"`);
  });

  it("en pantalla completa el mismo boton ofrece salir", () => {
    const html = barra({ pantallaCompleta: true });

    expect(botonDe(html, "Salir de pantalla completa")).toBeDefined();
    expect(botonDe(html, "Pantalla completa")).toBeUndefined();
  });

  it("medir dice si esta encendido", () => {
    expect(botonDe(barra({}), "Medir distancia y área")).toContain(
      'aria-pressed="false"',
    );
    expect(
      botonDe(barra({ midiendo: true }), "Medir distancia y área"),
    ).toContain('aria-pressed="true"');
  });

  it("las capas arrancan con los pines prendidos y el calor y los nombres apagados", () => {
    const html = barra({});
    const casilla = (texto: string) =>
      new RegExp(`<input[^>]*/>${texto}`).exec(html)?.[0] ?? "";

    expect(casilla("Pines")).toContain('checked=""');
    expect(casilla("Mapa de calor")).not.toContain("checked");
    expect(casilla("Nombres de calles")).not.toContain("checked");
  });

  it("no se imprime: la hoja impresa lleva el mapa, no sus botones", () => {
    expect(barra({})).toMatch(/<div[^>]*role="toolbar"[^>]*data-no-imprimir/);
  });
});

describe("PanelDeMedida", () => {
  it("sin puntos explica como empezar", () => {
    expect(renderToStaticMarkup(<PanelDeMedida medida={null} />)).toContain(
      "Haga clic en el mapa para marcar puntos.",
    );
  });

  it("con dos puntos dice la distancia y no inventa un area", () => {
    const html = renderToStaticMarkup(
      <PanelDeMedida medida={{ puntos: 2, distancia: "120 m", area: null }} />,
    );

    expect(html).toContain("120 m");
    expect(html).not.toContain("Área");
  });

  it("con tres puntos o mas dice tambien el area", () => {
    const html = renderToStaticMarkup(
      <PanelDeMedida
        medida={{ puntos: 3, distancia: "300 m", area: "4500 m²" }}
      />,
    );

    expect(html).toContain("4500 m²");
  });
});
