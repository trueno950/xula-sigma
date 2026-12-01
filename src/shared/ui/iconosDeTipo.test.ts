import { describe, expect, it } from "vitest";
import { svgDeTipo, TIPOS_CON_ICONO, TRAZOS_DE_TIPO } from "./iconosDeTipo";

describe("iconos de tipo", () => {
  it("cada tipo se dibuja con su propio icono", () => {
    const trazos = TIPOS_CON_ICONO.map((tipo) =>
      TRAZOS_DE_TIPO[tipo].join("|"),
    );

    expect(trazos.every((trazo) => trazo.length > 0)).toBe(true);
    expect(new Set(trazos).size).toBe(TIPOS_CON_ICONO.length);
  });

  it("el svg viaja adentro del codigo, sin archivos ni pedidos", () => {
    const svg = svgDeTipo("BACHE");

    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain('viewBox="0 0 256 256"');
    expect(svg).toContain("<path");
    expect(svg).not.toContain("http");
  });

  it("el trazo del icono se hereda del contenedor para que mande el color del estado", () => {
    expect(svgDeTipo("FUGA")).toContain('fill="currentColor"');
    expect(svgDeTipo("FUGA")).toContain('aria-hidden="true"');
  });
});
