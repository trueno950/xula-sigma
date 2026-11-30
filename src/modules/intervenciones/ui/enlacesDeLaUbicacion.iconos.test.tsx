import {
  ClockCounterClockwise,
  MapPin,
  MapTrifold,
} from "@phosphor-icons/react/ssr";
import type { ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { IntervencionGuardada } from "../application/puertos";
import { comoIntervencionId } from "../domain";
import { EnlacesDeLaUbicacion } from "./EnlacesDeLaUbicacion";

/** El trazo de un icono de Phosphor: lo que distingue a uno de otro. */
const trazoDe = (Icono: ComponentType<{ size?: number }>): string => {
  const trazo = /<path d="([^"]+)"/.exec(
    renderToStaticMarkup(<Icono size={16} />),
  )?.[1];
  if (!trazo) throw new Error("el icono no tiene trazo");
  return trazo;
};

const intervencion: IntervencionGuardada = {
  id: comoIntervencionId("33333333-3333-4333-8333-333333333333"),
  tipo: "OBRA",
  estado: "PLANIFICADA",
  fechaDeOcurrencia: "2026-01-15",
  lugarId: "lugar-1",
  calleId: "calle-1",
  reporteId: null,
  descripcion: "Bacheo de la calle",
  registradoPorUsuarioId: "usuario-1",
  capturadoEn: new Date("2026-03-01T12:00:00Z"),
  actualizadoEn: new Date("2026-03-01T12:00:00Z"),
};

const pagina = renderToStaticMarkup(
  <EnlacesDeLaUbicacion
    intervencion={intervencion}
    referencias={{
      lugar: "Colonia Centro",
      calle: "Calle 26",
      reporte: null,
      raizId: "raiz-1",
    }}
  />,
);

describe("EnlacesDeLaUbicacion, los iconos de la ficha del reporte", () => {
  it("el bloque de donde ocurrio lleva el pin, oculto al lector de pantalla", () => {
    expect(pagina).toMatch(
      /<svg[^>]*aria-hidden="true"[^>]*>(?:(?!<\/svg>).)*<\/svg><p[^>]*>Dónde ocurrió<\/p>/,
    );
    expect(pagina).toContain(trazoDe(MapPin));
  });

  it.each([
    [
      "/calles/calle-1/historial",
      "Ver historial de la calle",
      ClockCounterClockwise,
    ],
    ["/mapa-operativo\\?lugar=raiz-1", "Ver en el mapa", MapTrifold],
  ])("el enlace a %s lleva su icono antes del texto", (href, texto, Icono) => {
    const enlace = new RegExp(
      `<a[^>]*href="${href}"[^>]*><svg[^>]*aria-hidden="true"[^>]*>(?:(?!</svg>).)*</svg>${texto}</a>`,
    ).exec(pagina)?.[0];

    expect(enlace).toBeDefined();
    expect(enlace).toContain(trazoDe(Icono));
  });
});
