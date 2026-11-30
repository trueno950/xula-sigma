import { describe, expect, it } from "vitest";
import { colorDeEstado, construirLeyenda, type HechoContable } from "../domain";

const reporte = (tipo: string, estado: string): HechoContable => ({
  recurso: "REPORTE",
  tipo,
  estado,
});

const intervencion = (tipo: string, estado: string): HechoContable => ({
  recurso: "INTERVENCION",
  tipo,
  estado,
});

const sumaDe = (conteos: readonly { conteo: number }[]) =>
  conteos.reduce((total, entrada) => total + entrada.conteo, 0);

describe("construirLeyenda", () => {
  it("cuenta por tipo con su etiqueta y su icono", () => {
    const leyenda = construirLeyenda([
      reporte("BACHE", "RECIBIDO"),
      reporte("BACHE", "RESUELTO"),
      reporte("FUGA", "RECIBIDO"),
    ]);

    expect(leyenda.tipos).toEqual([
      {
        recurso: "REPORTE",
        tipo: "BACHE",
        etiqueta: "Bache",
        icono: "BACHE",
        conteo: 2,
      },
      {
        recurso: "REPORTE",
        tipo: "FUGA",
        etiqueta: "Fuga",
        icono: "FUGA",
        conteo: 1,
      },
    ]);
  });

  it("el mismo tipo en reporte e intervencion son dos renglones, no uno", () => {
    const leyenda = construirLeyenda([
      reporte("BACHE", "RECIBIDO"),
      intervencion("BACHE", "PLANIFICADA"),
    ]);

    expect(leyenda.tipos.map((entrada) => entrada.recurso)).toEqual([
      "REPORTE",
      "INTERVENCION",
    ]);
    expect(leyenda.tipos.map((entrada) => entrada.conteo)).toEqual([1, 1]);
  });

  it("cuenta por estado con el color que decidio el servidor", () => {
    const leyenda = construirLeyenda([
      reporte("BACHE", "RECIBIDO"),
      intervencion("OBRA", "PLANIFICADA"),
      intervencion("MEJORA", "PLANIFICADA"),
    ]);

    expect(leyenda.estados).toEqual([
      {
        estado: "RECIBIDO",
        etiqueta: "Recibido",
        color: colorDeEstado("RECIBIDO"),
        conteo: 1,
      },
      {
        estado: "PLANIFICADA",
        etiqueta: "Planificada",
        color: colorDeEstado("PLANIFICADA"),
        conteo: 2,
      },
    ]);
  });

  it("los dos conteos suman el total de hechos, sin perder ninguno", () => {
    const hechos = [
      reporte("BACHE", "RECIBIDO"),
      reporte("OTRO", "RECHAZADO"),
      intervencion("OBRA", "CANCELADA"),
      intervencion("MANTENIMIENTO", "FINALIZADA"),
    ];

    const leyenda = construirLeyenda(hechos);

    expect(sumaDe(leyenda.tipos)).toBe(hechos.length);
    expect(sumaDe(leyenda.estados)).toBe(hechos.length);
  });

  it("un tipo desconocido entra a la leyenda bajo el icono generico", () => {
    const leyenda = construirLeyenda([reporte("INVENTADO", "RECIBIDO")]);

    expect(leyenda.tipos).toEqual([
      {
        recurso: "REPORTE",
        tipo: "INVENTADO",
        etiqueta: "INVENTADO",
        icono: "OTRO",
        conteo: 1,
      },
    ]);
  });

  it("sin hechos la leyenda queda vacia y no inventa renglones", () => {
    expect(construirLeyenda([])).toEqual({
      tipos: [],
      estados: [],
      atrasados: 0,
      total: 0,
    });
  });

  /**
   * S3: el total que la leyenda muestra en su cabecera es el de hechos, no el
   * de pines ni el de calles: un pin agrupado cuenta cada hecho que lleva
   * adentro, igual que los dos conteos de abajo.
   */
  it("declara el total de hechos que resume", () => {
    const leyenda = construirLeyenda([
      reporte("BACHE", "RECIBIDO"),
      intervencion("OBRA", "PLANIFICADA"),
    ]);

    expect(leyenda.total).toBe(2);
  });

  it("los estados salen por avance, con los de reportes e intervenciones del mismo avance juntos", () => {
    const leyenda = construirLeyenda([
      intervencion("OBRA", "CANCELADA"),
      reporte("BACHE", "RESUELTO"),
      intervencion("OBRA", "EN_EJECUCION"),
      reporte("BACHE", "INVENTADO"),
      reporte("BACHE", "RECHAZADO"),
      intervencion("OBRA", "FINALIZADA"),
      reporte("BACHE", "EN_ATENCION"),
      intervencion("OBRA", "PLANIFICADA"),
      reporte("BACHE", "RECIBIDO"),
    ]);

    expect(leyenda.estados.map((entrada) => entrada.estado)).toEqual([
      "RECIBIDO",
      "PLANIFICADA",
      "EN_ATENCION",
      "EN_EJECUCION",
      "RESUELTO",
      "FINALIZADA",
      "RECHAZADO",
      "CANCELADA",
      "INVENTADO",
    ]);
  });

  it("los tipos de reportes van antes que los de intervenciones", () => {
    const leyenda = construirLeyenda([
      intervencion("BACHE", "PLANIFICADA"),
      reporte("ALUMBRADO", "RECIBIDO"),
      intervencion("OBRA", "PLANIFICADA"),
      reporte("BACHE", "RECIBIDO"),
    ]);

    expect(
      leyenda.tipos.map((entrada) => `${entrada.recurso}:${entrada.tipo}`),
    ).toEqual([
      "REPORTE:ALUMBRADO",
      "REPORTE:BACHE",
      "INTERVENCION:BACHE",
      "INTERVENCION:OBRA",
    ]);
  });
});
