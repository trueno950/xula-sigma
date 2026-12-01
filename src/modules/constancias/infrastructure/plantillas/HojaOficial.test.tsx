import { renderToBuffer } from "@react-pdf/renderer";
import { describe, expect, it } from "vitest";
import { textoDePdf } from "../../textoDePdfDePrueba";
import { HojaOficial } from "./HojaOficial";
import type { PropsDePlantilla } from "./tipos";

const PIXEL_PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";

const propsBase: PropsDePlantilla = {
  tipo: "RESIDENCIA",
  folio: "RES-2026-000001",
  expedidaEn: "2026-12-01",
  datos: {
    titular: { nombreCompleto: "Juan Poot" },
    direccion: {
      texto: "Calle 20 #10",
      residenciaId: "residencia-1",
      desdeEn: "2024-01-01",
    },
    firmante: { nombre: "Maria Poot", cargo: "Secretaria Municipal" },
    leyendaDePie: "Gobierno que trabaja",
  },
  municipio: { nombre: "Motul" },
  qrDataUrl: PIXEL_PNG,
  urlDeValidacion: "https://motul.xula.localhost/validar/RES-2026-000001",
  reimpresion: false,
  cancelada: false,
};

const textoDe = async (props: Partial<PropsDePlantilla>) =>
  // Los saltos de linea del PDF parten las oraciones: se comparan sin ellos.
  (
    await textoDePdf(
      await renderToBuffer(<HojaOficial {...propsBase} {...props} />),
    )
  ).replace(/\s+/g, " ");

describe("HojaOficial", () => {
  it("lleva membrete, folio, titulo, destinatario y firma", async () => {
    const texto = await textoDe({});

    expect(texto).toContain("H. AYUNTAMIENTO DE MOTUL");
    expect(texto).toContain("RES-2026-000001");
    expect(texto).toContain("CONSTANCIA DE RESIDENCIA");
    expect(texto).toContain("A QUIEN CORRESPONDA:");
    expect(texto).toContain("ATENTAMENTE");
    expect(texto).toContain("Maria Poot");
    expect(texto).toContain("Secretaria Municipal");
    expect(texto).toContain("Gobierno que trabaja");
  });

  it("dice el texto del tipo con la fecha de expedicion", async () => {
    const texto = await textoDe({});

    expect(texto).toContain("tiene su residencia en Calle 20 #10");
    expect(texto).toContain("el 1 de diciembre de 2026");
  });

  it("el pie dice donde verificar el documento", async () => {
    expect(await textoDe({})).toContain(
      "https://motul.xula.localhost/validar/RES-2026-000001",
    );
  });

  it("una cancelada lleva CANCELADA y no REIMPRESIÓN", async () => {
    const texto = await textoDe({ cancelada: true, reimpresion: true });

    expect(texto).toContain("CANCELADA");
    expect(texto).not.toContain("REIMPRESIÓN");
  });

  it("una reimpresion vigente lleva su marca", async () => {
    expect(await textoDe({ reimpresion: true })).toContain("REIMPRESIÓN");
  });
});
