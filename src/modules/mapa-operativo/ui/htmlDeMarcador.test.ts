import { describe, expect, it } from "vitest";
import { comoIdDeReporteEnMapa, type MarcadorDeMapa } from "../domain";
import { htmlDeLaVentana, htmlDeMarcador } from "./htmlDeMarcador";
import {
  HECHO_DE_INTERVENCION,
  HECHO_DE_REPORTE,
  marcadorDe,
} from "./mapaDePrueba";

describe("htmlDeMarcador", () => {
  it("el pin lleva el color que decidio el servidor, no una paleta del cliente", () => {
    expect(htmlDeMarcador(marcadorDe([HECHO_DE_REPORTE]))).toContain(
      `background:${HECHO_DE_REPORTE.color}`,
    );
  });

  it("el pin lleva el icono svg de su tipo adentro", () => {
    const html = htmlDeMarcador(marcadorDe([HECHO_DE_REPORTE]));

    expect(html).toContain("<svg");
    expect(html).toContain("<path");
  });

  it("el pin lleva el numero de orden de su fila, aunque la calle tenga un solo hecho", () => {
    const html = htmlDeMarcador(marcadorDe([HECHO_DE_REPORTE], { orden: 2 }));

    expect(html).toContain('data-orden="2"');
    expect(html).toContain(">2<");
  });

  /**
   * L3: la insignia lleva el orden de su fila, que es lo que liga las dos
   * vistas. S6 suma el conteo aparte, en otra esquina: los dos numeros no
   * compiten por el mismo lugar.
   */
  it("varios hechos sobre la misma calle no cambian el numero del pin", () => {
    const marcador = marcadorDe([HECHO_DE_REPORTE, HECHO_DE_INTERVENCION], {
      orden: 1,
    });

    expect(htmlDeMarcador(marcador)).toContain('data-orden="1"');
  });
});

describe("htmlDeMarcador, una calle con varios hechos (S5-S8)", () => {
  const OTRO_REPORTE = {
    ...HECHO_DE_REPORTE,
    id: comoIdDeReporteEnMapa("reporte-2"),
    etiqueta: "REP-2",
  };

  it("con mas de un estado, el aro se reparte por color y por cuantos hay de cada uno", () => {
    const html = htmlDeMarcador(
      marcadorDe([HECHO_DE_REPORTE, OTRO_REPORTE, HECHO_DE_INTERVENCION]),
    );

    expect(html).toContain('data-estados="2"');
    expect(html).toContain(
      `conic-gradient(${HECHO_DE_REPORTE.color} 0% 66.67%,${HECHO_DE_INTERVENCION.color} 66.67% 100%)`,
    );
  });

  it("con un solo estado no hay aro repartido", () => {
    const html = htmlDeMarcador(marcadorDe([HECHO_DE_REPORTE, OTRO_REPORTE]));

    expect(html).not.toContain("conic-gradient");
    expect(html).not.toContain("data-estados");
  });

  it("un color fuera de la paleta no llega al aro", () => {
    const html = htmlDeMarcador(
      marcadorDe([HECHO_DE_REPORTE], {
        porciones: [
          { color: "red;background:url(x)", conteo: 1 },
          { color: HECHO_DE_REPORTE.color, conteo: 1 },
        ],
      }),
    );

    expect(html).not.toContain("url(x)");
  });

  it("con mas de un hecho, el pin lleva el total aparte de su orden (S6)", () => {
    const html = htmlDeMarcador(
      marcadorDe([HECHO_DE_REPORTE, OTRO_REPORTE], { orden: 4 }),
    );

    expect(html).toContain('data-hechos="2"');
    expect(html).toContain('data-orden="4"');
  });

  it("un hecho solo no lleva contador", () => {
    expect(htmlDeMarcador(marcadorDe([HECHO_DE_REPORTE]))).not.toContain(
      "data-hechos",
    );
  });

  it("una calle con reportes y obras a la vez lleva la marca de obra (S8)", () => {
    expect(
      htmlDeMarcador(marcadorDe([HECHO_DE_REPORTE, HECHO_DE_INTERVENCION])),
    ).toContain('data-mixto="1"');
    expect(
      htmlDeMarcador(marcadorDe([HECHO_DE_REPORTE, OTRO_REPORTE])),
    ).not.toContain("data-mixto");
  });

  it("la ventana dice cuantos reportes y cuantas obras hay (S8)", () => {
    expect(
      htmlDeLaVentana(
        marcadorDe([HECHO_DE_REPORTE, OTRO_REPORTE, HECHO_DE_INTERVENCION]),
      ),
    ).toContain("2 reportes · 1 obra");
    expect(htmlDeLaVentana(marcadorDe([HECHO_DE_REPORTE]))).not.toContain(
      "reporte ·",
    );
  });
});

describe("htmlDeMarcador, la senal de atraso de S1", () => {
  it("un pin con un reporte atrasado se marca, y uno sin atraso no", () => {
    const atrasado = marcadorDe([HECHO_DE_REPORTE], {
      hechos: [{ ...HECHO_DE_REPORTE, diasDeAtraso: 10 }],
    });

    expect(htmlDeMarcador(atrasado)).toContain('data-atrasado="1"');
    expect(htmlDeMarcador(marcadorDe([HECHO_DE_REPORTE]))).not.toContain(
      "data-atrasado",
    );
  });

  it("un pin agrupado se marca si cualquiera de sus hechos esta atrasado", () => {
    const marcador = marcadorDe([], {
      hechos: [
        { ...HECHO_DE_REPORTE, diasDeAtraso: null },
        { ...HECHO_DE_INTERVENCION, diasDeAtraso: null },
        {
          ...HECHO_DE_REPORTE,
          id: comoIdDeReporteEnMapa("reporte-2"),
          diasDeAtraso: 3,
        },
      ],
    });

    expect(htmlDeMarcador(marcador)).toContain('data-atrasado="1"');
  });
});

describe("htmlDeLaVentana", () => {
  const marcador = marcadorDe([HECHO_DE_REPORTE, HECHO_DE_INTERVENCION]);

  it("nombra la calle y dice cuantos hechos lleva adentro", () => {
    const html = htmlDeLaVentana(marcador);

    expect(html).toContain("Calle 26 x 31 y 33");
    expect(html).toContain("2 hechos en esta calle");
  });

  it("una calle con un solo hecho lo dice en singular", () => {
    expect(htmlDeLaVentana(marcadorDe([HECHO_DE_REPORTE]))).toContain(
      "1 hecho en esta calle",
    );
  });

  it("lista el folio, el tipo y el estado de cada hecho", () => {
    const html = htmlDeLaVentana(marcador);

    expect(html).toContain("REP-1");
    expect(html).toContain("Bache");
    expect(html).toContain("Recibido");
    expect(html).toContain("Obra");
    expect(html).toContain("Planificada");
  });

  it("enlaza cada hecho a su detalle", () => {
    const html = htmlDeLaVentana(marcador);

    expect(html).toContain('href="/reportes/detalle/reporte-1"');
    expect(html).toContain('href="/intervenciones/intervencion-1"');
  });

  it("escapa el folio y el enlace, que vienen de la base", () => {
    const hostil: MarcadorDeMapa = marcadorDe([
      {
        ...HECHO_DE_REPORTE,
        etiqueta: 'REP <1> & "x"',
        href: '/reportes/detalle/"><script>',
      },
    ]);

    const html = htmlDeLaVentana(hostil);

    expect(html).toContain("REP &lt;1&gt; &amp; &quot;x&quot;");
    expect(html).not.toContain("<script>");
  });
});
