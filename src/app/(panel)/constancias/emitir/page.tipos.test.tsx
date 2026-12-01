import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const contextoActualMock = vi.hoisted(() => vi.fn());
const notFoundMock = vi.hoisted(() => vi.fn());
const buscarTitularesMock = vi.hoisted(() => vi.fn());
const vistaPreviaMock = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({ notFound: notFoundMock }));
vi.mock("@/shared/auth", () => ({ contextoActual: contextoActualMock }));
vi.mock("@/modules/constancias/ui/actions/emitirConstanciaAction", () => ({
  emitirConstanciaAction: "emitir-action",
}));
vi.mock("@/modules/constancias", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/modules/constancias")>()),
  buscarTitulares: buscarTitularesMock,
  vistaPreviaDeConstancia: vistaPreviaMock,
}));

const { default: PaginaDeEmisionDeConstancia } = await import("./page");

const PERSONA_ID = "22222222-2222-4222-8222-222222222222";

const contexto = {
  ayuntamientoId: "11111111-1111-4111-8111-111111111111",
  usuario: { id: "usuario-1", rol: "OPERADOR" as const },
  origen: "web" as const,
};

const VISTA = {
  clase: "vista" as const,
  vista: {
    municipio: "Motul",
    titular: { nombreCompleto: "Guadalupe Kumul Poot" },
    direccion: {
      texto: "Calle 20 101, Colonia Centro, Motul",
      desdeEn: "2026-10-01",
    },
    firmante: { nombre: "Maria Poot", cargo: "Secretaria Municipal" },
  },
};

const pintar = async (
  searchParams: Record<string, string | string[] | undefined> = {},
) =>
  renderToStaticMarkup(
    await PaginaDeEmisionDeConstancia({
      searchParams: Promise.resolve(searchParams),
    }),
  );

beforeEach(() => {
  vi.clearAllMocks();
  // `notFound()` de Next corta el render lanzando: sin eso el codigo que lo
  // llama seguiria con un `undefined` que nunca pasa en produccion.
  notFoundMock.mockImplementation(() => {
    throw new Error("NEXT_NOT_FOUND");
  });
  contextoActualMock.mockResolvedValue(contexto);
  buscarTitularesMock.mockResolvedValue({ titulares: [], hayMas: false });
  vistaPreviaMock.mockResolvedValue(VISTA);
});

/**
 * S4: sin `?personaId=` la pantalla ofrece buscar a la persona ahi mismo.
 * Antes solo decia «Ir al padron», que es un callejon.
 */

describe("PaginaDeEmisionDeConstancia por tipo", () => {
  it("ofrece los cinco tipos y marca el elegido", async () => {
    const html = await pintar({ personaId: PERSONA_ID, tipo: "ORIGEN" });

    for (const tipo of [
      "RESIDENCIA",
      "ORIGEN",
      "BAJOS_RECURSOS",
      "DEPENDENCIA_ECONOMICA",
    ]) {
      expect(html).toContain(`tipo=${tipo}`);
    }
    expect(html).toMatch(/aria-current="page"[^>]*>.*Origen/s);
    expect(html).toContain('name="tipo" value="ORIGEN"');
  });

  it("un tipo desconocido cae a vecindad", async () => {
    const html = await pintar({
      personaId: PERSONA_ID,
      tipo: "BUENA_CONDUCTA",
    });

    expect(html).toContain('name="tipo" value="VECINDAD"');
  });

  it("dependencia sin dependiente busca a la persona en el padron", async () => {
    await pintar({
      personaId: PERSONA_ID,
      tipo: "DEPENDENCIA_ECONOMICA",
      qDependiente: "ana",
    });

    expect(buscarTitularesMock).toHaveBeenCalledWith("ana", contexto);
  });

  it("pasa el dependiente elegido a la vista previa", async () => {
    const dependienteId = "33333333-3333-4333-8333-333333333333";
    await pintar({
      personaId: PERSONA_ID,
      tipo: "DEPENDENCIA_ECONOMICA",
      dependienteId,
    });

    expect(vistaPreviaMock).toHaveBeenCalledWith(PERSONA_ID, contexto, {
      dependienteId,
    });
  });
});
