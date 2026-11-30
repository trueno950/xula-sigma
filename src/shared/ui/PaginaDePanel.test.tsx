import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PaginaDePanel } from "./PaginaDePanel";

describe("PaginaDePanel", () => {
  it("pinta titulo, descripcion y accion", () => {
    const html = renderToStaticMarkup(
      <PaginaDePanel
        titulo="Padrón"
        descripcion="Personas del municipio."
        accion={<a href="/padron/alta">Alta</a>}
      >
        <p>contenido</p>
      </PaginaDePanel>,
    );

    expect(html).toMatch(/<h1[^>]*>Padrón<\/h1>/);
    expect(html).toContain("Personas del municipio.");
    expect(html).toContain("Alta");
  });

  it("en movil la accion baja a su propia linea a todo el ancho", () => {
    const html = renderToStaticMarkup(
      <PaginaDePanel titulo="Padrón" accion={<a href="/padron/alta">Alta</a>}>
        <p>contenido</p>
      </PaginaDePanel>,
    );

    expect(html).toMatch(
      /<div class="[^"]*max-sm:w-full[^"]*"><a href="\/padron\/alta">/,
    );
  });

  it("la etiqueta va junto al titulo como pastilla, no como dato monoespaciado", () => {
    const html = renderToStaticMarkup(
      <PaginaDePanel titulo="Colonia Centro" etiqueta="Colonia">
        <p>contenido</p>
      </PaginaDePanel>,
    );

    expect(html).toMatch(/<h1[^>]*>Colonia Centro<\/h1>/);
    expect(html).toMatch(
      /<span[^>]*rounded-pill[^>]*bg-caliza-relleno[^>]*>Colonia/,
    );
    expect(html).not.toContain("font-mono");
    expect(html.indexOf("Colonia</span>")).toBeGreaterThan(
      html.indexOf("</h1>"),
    );
  });

  it("sin etiqueta no pinta pastilla", () => {
    const html = renderToStaticMarkup(
      <PaginaDePanel titulo="a">x</PaginaDePanel>,
    );

    expect(html).not.toContain("rounded-pill");
  });

  it("la migaja va antes del titulo", () => {
    const html = renderToStaticMarkup(
      <PaginaDePanel titulo="Detalle" migaja={<nav>ruta</nav>}>
        <p>contenido</p>
      </PaginaDePanel>,
    );

    expect(html.indexOf("ruta")).toBeLessThan(html.indexOf("<h1"));
  });

  it("limita el ancho a 1200px en listas y 720px en formularios", () => {
    const lista = renderToStaticMarkup(
      <PaginaDePanel titulo="a">x</PaginaDePanel>,
    );
    const formulario = renderToStaticMarkup(
      <PaginaDePanel titulo="a" ancho="formulario">
        x
      </PaginaDePanel>,
    );

    expect(lista).toContain("max-w-[1200px]");
    expect(formulario).toContain("max-w-[720px]");
  });

  /**
   * S13 de `reportes-ux`: el detalle sostiene dos columnas, asi que sube a
   * 1040px. Los tres anchos que ya existian no se mueven.
   */
  it("el detalle de dos columnas ensancha a 1040px sin tocar los otros anchos", () => {
    const html = (
      ancho: "lista" | "detalle" | "formulario" | "detalleAmplio" = "lista",
    ) =>
      renderToStaticMarkup(
        <PaginaDePanel titulo="a" ancho={ancho}>
          x
        </PaginaDePanel>,
      );

    expect(html("detalleAmplio")).toContain("max-w-[1040px]");
    expect(html("detalleAmplio")).not.toContain("max-w-[720px]");
    expect(html()).toContain("max-w-[1200px]");
    expect(html("detalle")).toContain("max-w-[720px]");
    expect(html("formulario")).toContain("max-w-[720px]");
  });

  /**
   * El mapa operativo pide todo el ancho de la ventana: con el tope de las
   * listas, en una pantalla grande el mapa dejaba de crecer.
   */
  it("el ancho completo no pone tope, para pantallas como el mapa", () => {
    const html = renderToStaticMarkup(
      <PaginaDePanel titulo="a" ancho="completo">
        x
      </PaginaDePanel>,
    );

    expect(html).not.toMatch(/max-w-\[\d+px\]/);
    expect(html).toContain("max-w-none");
  });
});
