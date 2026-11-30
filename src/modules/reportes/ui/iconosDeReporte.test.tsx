import {
  CheckCircle,
  CircleDashed,
  ClockCounterClockwise,
  MapPin,
  MapTrifold,
  UsersThree,
  WarningCircle,
  XCircle,
} from "@phosphor-icons/react/ssr";
import type { ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ReporteDeDetalle } from "../application/detalleDeReporte";
import type { MovimientoGuardado } from "../application/puertosDeMovimientos";
import { comoMovimientoId, comoReporteId } from "../domain";
import { FichaDeReporte } from "./FichaDeReporte";
import { HistorialDeReporte } from "./HistorialDeReporte";

const ID = "11111111-1111-4111-8111-111111111111";

/**
 * El trazo de un icono de Phosphor: lo unico del `<svg>` que distingue a uno
 * de otro, asi que un test puede decir cual se pinto sin mirar clases.
 */
const trazoDe = (Icono: ComponentType<{ size?: number }>): string => {
  const trazo = /<path d="([^"]+)"/.exec(
    renderToStaticMarkup(<Icono size={18} />),
  )?.[1];
  if (!trazo) throw new Error("el icono no tiene trazo");
  return trazo;
};

const reporte: ReporteDeDetalle = {
  id: comoReporteId(ID),
  folio: "REP-2026-000123",
  tipo: "BACHE",
  estado: "RECIBIDO",
  areaResponsable: null,
  lugarId: "lugar-1",
  calleId: "calle-1",
  referencia: null,
  descripcion: "Bache enorme",
  personaId: null,
  motivoDeRechazo: null,
  duplicadoDeReporteId: null,
  registradoPorUsuarioId: "u1",
  registradoEn: new Date("2026-11-16T17:15:00Z"),
  actualizadoEn: new Date("2026-11-16T17:15:00Z"),
  fechaDeRegistro: "2026-11-16",
  ubicacion: {
    modo: "CALLE",
    lugar: "Colonia Centro",
    calleId: "calle-1",
    calle: "Calle 26",
    domicilio: null,
    raizId: "raiz-1",
  },
};

const movimiento = (
  parcial: Partial<MovimientoGuardado>,
): MovimientoGuardado => ({
  id: comoMovimientoId("33333333-3333-4333-8333-333333333333"),
  ayuntamientoId: "motul" as MovimientoGuardado["ayuntamientoId"],
  reporteId: comoReporteId(ID),
  usuarioId: "usuario-1",
  estadoAnterior: null,
  estadoNuevo: "RECIBIDO",
  areaAsignada: null,
  motivo: null,
  ocurridoEn: new Date("2026-03-01T18:00:00Z"),
  ...parcial,
});

describe("FichaDeReporte, iconos de donde ocurrio", () => {
  const pagina = renderToStaticMarkup(
    <FichaDeReporte reporte={reporte} atraso={null} />,
  );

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
    ["/mapa-operativo?lugar=raiz-1", "Ver en el mapa", MapTrifold],
  ])("el enlace a %s lleva su icono antes del texto", (href, texto, Icono) => {
    const enlace = new RegExp(
      `<a[^>]*href="${href.replace("?", "\\?")}"[^>]*><svg[^>]*aria-hidden="true"[^>]*>(?:(?!</svg>).)*</svg>${texto}</a>`,
    ).exec(pagina)?.[0];

    expect(enlace).toBeDefined();
    expect(enlace).toContain(trazoDe(Icono));
  });
});

describe("HistorialDeReporte, un icono por movimiento", () => {
  it.each([
    ["el alta", {}, CircleDashed],
    [
      "la asignacion de area",
      {
        estadoAnterior: "RECIBIDO",
        estadoNuevo: null,
        areaAsignada: "OBRAS_PUBLICAS",
      },
      UsersThree,
    ],
    [
      "pasar a en atencion",
      { estadoAnterior: "RECIBIDO", estadoNuevo: "EN_ATENCION" },
      WarningCircle,
    ],
    [
      "resolver",
      { estadoAnterior: "EN_ATENCION", estadoNuevo: "RESUELTO" },
      CheckCircle,
    ],
    [
      "rechazar",
      { estadoAnterior: "RECIBIDO", estadoNuevo: "RECHAZADO" },
      XCircle,
    ],
  ] as const)("%s se marca con su icono", (_caso, parcial, Icono) => {
    const pagina = renderToStaticMarkup(
      <HistorialDeReporte historial={[movimiento(parcial)]} />,
    );

    expect(pagina).toMatch(/<li[^>]*><svg[^>]*aria-hidden="true"/);
    expect(pagina).toContain(trazoDe(Icono));
  });
});
