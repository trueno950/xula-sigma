import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { colorDeEstado, construirLeyenda } from "../domain";
import { LeyendaDelMapa } from "./LeyendaDelMapa";
import { textoPlano } from "./mapaDePrueba";

const LEYENDA = construirLeyenda([
  { recurso: "REPORTE", tipo: "BACHE", estado: "RECIBIDO" },
  { recurso: "REPORTE", tipo: "BACHE", estado: "RESUELTO" },
  { recurso: "INTERVENCION", tipo: "OBRA", estado: "PLANIFICADA" },
]);

/**
 * S3: la leyenda vive dentro del mapa como una capa compacta y plegable, y es
 * HTML del servidor: sin JavaScript se lee igual. Sus colores vienen
 * decididos desde el servidor, no de una paleta del cliente.
 */
describe("LeyendaDelMapa", () => {
  it("es una capa plegable abierta por defecto, con el total de hechos", () => {
    const html = renderToStaticMarkup(<LeyendaDelMapa leyenda={LEYENDA} />);

    expect(html).toContain("<details");
    expect(html).toContain("open");
    expect(textoPlano(html)).toContain("Leyenda 3 hechos");
  });

  it("lista cada tipo con su icono, su etiqueta y su conteo, sin repetir el recurso", () => {
    const html = renderToStaticMarkup(<LeyendaDelMapa leyenda={LEYENDA} />);
    const texto = textoPlano(html);

    expect(html).toContain('aria-label="Tipos de reportes"');
    expect(texto).toContain("Bache 2");
    expect(texto).toContain("Obra 1");
    expect(texto).not.toContain("(reporte)");
    expect(texto).not.toContain("(intervención)");
    expect(html).toContain("<svg");
  });

  it("lista cada estado con el color que decidio el servidor y su palabra", () => {
    const html = renderToStaticMarkup(<LeyendaDelMapa leyenda={LEYENDA} />);
    const texto = textoPlano(html);

    expect(html).toContain('aria-label="Conteo por estado"');
    expect(texto).toContain("Recibido 1");
    expect(texto).toContain("Planificada 1");
    expect(html).toContain(colorDeEstado("RECIBIDO"));
  });

  it("marca el atraso con el mismo aro rojo del pin, y lo dice con la palabra", () => {
    const html = renderToStaticMarkup(
      <LeyendaDelMapa leyenda={{ ...LEYENDA, atrasados: 2 }} />,
    );

    expect(html).toContain('aria-label="Conteo de atrasados"');
    expect(textoPlano(html)).toContain("Atrasados 2");
    expect(html).toContain("ring-senial-error");
  });

  it("sin atrasados el renglon no aparece", () => {
    const html = renderToStaticMarkup(<LeyendaDelMapa leyenda={LEYENDA} />);

    expect(html).not.toContain('aria-label="Conteo de atrasados"');
    expect(textoPlano(html)).not.toContain("Atrasados");
  });

  it("explica como se lee un pin con varios hechos (S5-S8)", () => {
    const html = renderToStaticMarkup(<LeyendaDelMapa leyenda={LEYENDA} />);
    const texto = textoPlano(html);

    // Plegado: abierto, la leyenda tapaba los pines del centro del mapa.
    expect(html).toMatch(
      /<details class="[^"]*"><summary[^>]*>Cómo leer un pin/,
    );

    // Cada senal es el termino de su definicion: la que se ve en el mapa va
    // en el <dt> y lo que significa, en su <dd>.
    const pares = [
      ...html.matchAll(/<dt[^>]*>([^<]*)<\/dt><dd[^>]*>([^<]*)<\/dd>/g),
    ].map(([, senal, significado]) => [senal, significado]);
    // Cada senal dice donde esta en el pin y para que sirve.
    expect(pares.map(([senal]) => senal)).toEqual([
      "Número negro, arriba a la derecha",
      "Número blanco, abajo a la izquierda",
      "Aro de colores",
      "Casco, abajo a la derecha",
      "Círculo oscuro con número",
    ]);
    expect(pares[0]?.[1]).toContain("número de la calle en el listado");
    expect(pares[1]?.[1]).toContain("Cuántos reportes y obras");
    expect(pares[2]?.[1]).toContain("«Por estado»");
    expect(pares[4]?.[1]).toContain("Haga clic para acercarse");
    expect(texto).toContain("Cómo leer un pin");
  });

  it("no dibuja una leyenda vacia", () => {
    const html = renderToStaticMarkup(
      <LeyendaDelMapa
        leyenda={{ tipos: [], estados: [], atrasados: 0, total: 0 }}
      />,
    );

    expect(html).toBe("");
  });

  it("separa los tipos de reportes y los de intervenciones bajo su propio titulo", () => {
    const html = renderToStaticMarkup(
      <LeyendaDelMapa
        leyenda={construirLeyenda([
          { recurso: "REPORTE", tipo: "BACHE", estado: "RECIBIDO" },
          { recurso: "INTERVENCION", tipo: "BACHE", estado: "PLANIFICADA" },
          { recurso: "INTERVENCION", tipo: "BACHE", estado: "PLANIFICADA" },
        ])}
      />,
    );
    const lista = (nombre: string) =>
      textoPlano(
        new RegExp(`<ul aria-label="${nombre}"[^>]*>.*?</ul>`).exec(
          html,
        )?.[0] ?? "",
      ).trim();

    expect(textoPlano(html)).toContain("Reportes");
    expect(textoPlano(html)).toContain("Intervenciones");
    expect(lista("Tipos de reportes")).toBe("Bache 1");
    expect(lista("Tipos de intervenciones")).toBe("Bache 2");
  });
});
