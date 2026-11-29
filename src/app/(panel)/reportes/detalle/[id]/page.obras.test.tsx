import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * S5 de `reportes-y-obras-coherentes` sobre la pagina real: las obras del
 * reporte se ven con su estado para cualquier rol y tambien con el reporte
 * cerrado, y con una obra abierta el panel no ofrece resolver ni rechazar.
 * Mismo andamiaje que `page.obra.test.tsx`, que ya esta en el limite.
 */
const contextoActualMock = vi.hoisted(() => vi.fn());
const detalleDeReporteMock = vi.hoisted(() => vi.fn());
const historialDeReporteMock = vi.hoisted(() => vi.fn());
const leerUmbralDeAtrasoMock = vi.hoisted(() => vi.fn());
const obrasDeReporteMock = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({ notFound: vi.fn(), redirect: vi.fn() }));
vi.mock("@/shared/auth", () => ({ contextoActual: contextoActualMock }));
vi.mock("@/shared/lib/fecha", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/lib/fecha")>()),
  hoyEnMerida: () => "2026-11-20",
}));
vi.mock("@/modules/reportes/ui/actions/cambiarEstadoAction", () => ({
  cambiarEstadoAction: "estado-action",
}));
vi.mock("@/modules/reportes/ui/actions/asignarAreaAction", () => ({
  asignarAreaAction: "area-action",
}));
vi.mock("@/modules/reportes", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/modules/reportes")>()),
  detalleDeReporte: detalleDeReporteMock,
  historialDeReporte: historialDeReporteMock,
  leerUmbralDeAtraso: leerUmbralDeAtrasoMock,
}));
vi.mock("@/modules/intervenciones", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/modules/intervenciones")>()),
  ProgramarObra: ({ obras }: { obras?: readonly unknown[] }) => (
    <div data-obras={obras?.length ?? 0}>formulario de programar obra</div>
  ),
  obrasDeReporte: obrasDeReporteMock,
}));

const { default: PaginaDeDetalleDeReporte } = await import("./page");

const ID = "11111111-1111-4111-8111-111111111111";
const OBRA = "33333333-3333-4333-8333-333333333333";

const obraDe = (estado: string) => ({
  id: OBRA,
  tipo: "BACHE",
  estado,
  fechaDeOcurrencia: "2026-11-20",
});

const reporte = {
  id: ID,
  folio: "REP-2026-000123",
  tipo: "BACHE",
  estado: "EN_ATENCION",
  areaResponsable: null,
  lugarId: "lugar-1",
  calleId: "calle-1",
  referencia: null,
  descripcion: "Bache en la calle 20",
  personaId: null,
  motivoDeRechazo: null,
  duplicadoDeReporteId: null,
  registradoPorUsuarioId: "u1",
  registradoEn: new Date("2026-11-16T17:15:00Z"),
  actualizadoEn: new Date("2026-11-16T17:15:00Z"),
  fechaDeRegistro: "2026-11-16",
  ubicacion: {
    modo: "CALLE" as const,
    lugar: "Colonia Centro",
    calleId: "calle-1",
    calle: "Calle 26",
    domicilio: null,
    raizId: "raiz-1",
  },
};

const html = async (parametros: Record<string, string> = {}, id = ID) =>
  renderToStaticMarkup(
    await PaginaDeDetalleDeReporte({
      params: Promise.resolve({ id }),
      searchParams: Promise.resolve(parametros),
    }),
  );

beforeEach(() => {
  vi.clearAllMocks();
  contextoActualMock.mockResolvedValue({
    ayuntamientoId: "motul",
    usuario: { id: "u1", rol: "ADMIN_MUNICIPAL" },
    origen: "web",
  });
  detalleDeReporteMock.mockResolvedValue(reporte);
  historialDeReporteMock.mockResolvedValue([]);
  leerUmbralDeAtrasoMock.mockResolvedValue(7);
  obrasDeReporteMock.mockResolvedValue([]);
});

const comoRol = (rol: string) =>
  contextoActualMock.mockResolvedValue({
    ayuntamientoId: "motul",
    usuario: { id: "u1", rol },
    origen: "web",
  });

describe("las obras del reporte en su detalle (S5)", () => {
  it("quien no administra igual ve la obra y su estado", async () => {
    comoRol("CONSULTA");
    obrasDeReporteMock.mockResolvedValue([obraDe("EN_EJECUCION")]);

    const pagina = await html();

    expect(pagina).toContain("Obras de este reporte");
    expect(pagina).toContain("En ejecución");
    expect(pagina).toContain(`href="/intervenciones/${OBRA}"`);
  });

  it("un reporte resuelto sigue diciendo que obra lo cerro", async () => {
    detalleDeReporteMock.mockResolvedValue({ ...reporte, estado: "RESUELTO" });
    obrasDeReporteMock.mockResolvedValue([obraDe("FINALIZADA")]);

    const pagina = await html();

    expect(pagina).toContain("Obras de este reporte");
    expect(pagina).toContain("Finalizada");
  });

  it("con una obra abierta no ofrece resolver ni rechazar", async () => {
    obrasDeReporteMock.mockResolvedValue([obraDe("PLANIFICADA")]);

    const pagina = await html();

    expect(pagina).not.toContain("Marcar resuelto");
    expect(pagina).not.toContain("Rechazar reporte");
    expect(pagina).toContain("primero finalice o cancele sus obras abiertas");
  });

  it("con sus obras terminadas vuelve a ofrecer resolver", async () => {
    obrasDeReporteMock.mockResolvedValue([obraDe("CANCELADA")]);

    expect(await html()).toContain("Marcar resuelto");
  });

  it("las obras se listan una sola vez, no tambien dentro de programar", async () => {
    obrasDeReporteMock.mockResolvedValue([obraDe("PLANIFICADA")]);

    expect(await html()).toContain('data-obras="0"');
  });
});
