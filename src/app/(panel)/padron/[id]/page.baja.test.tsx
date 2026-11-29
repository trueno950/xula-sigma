import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  contextoActual: vi.fn(),
  personaPorId: vi.fn(),
  sugerirDuplicados: vi.fn(),
  historialDeResidencias: vi.fn(),
  listarDomicilios: vi.fn(),
  registroDeMudanza: vi.fn(),
}));

vi.mock("next/navigation", () => ({ notFound: vi.fn() }));
vi.mock("@/shared/auth", () => ({ contextoActual: mocks.contextoActual }));
vi.mock("@/modules/padron", async () => ({
  ...(await vi.importActual<typeof import("@/modules/padron")>(
    "@/modules/padron",
  )),
  personaPorId: mocks.personaPorId,
  sugerirDuplicados: mocks.sugerirDuplicados,
}));
vi.mock("@/modules/territorio", async () => ({
  ...(await vi.importActual<typeof import("@/modules/territorio")>(
    "@/modules/territorio",
  )),
  historialDeResidencias: mocks.historialDeResidencias,
  listarDomicilios: mocks.listarDomicilios,
  HistorialDeResidencias: () => null,
  RegistroDeMudanza: (props: unknown) => {
    mocks.registroDeMudanza(props);
    return <p>Registrar mudanza</p>;
  },
}));
vi.mock("@/modules/padron/ui/actions/editarPersona.action", () => ({
  editarPersonaAction: "editar",
}));
vi.mock("@/modules/territorio/ui/actions/darDeBajaPersonaAction", () => ({
  darDeBajaPersonaAction: "baja",
}));
vi.mock("@/modules/padron/ui/actions/fusionarPersonas.action", () => ({
  fusionarPersonasAction: "fusionar",
}));

const { default: PaginaDeDetalleDePersona } = await import("./page");

const ID = "11111111-1111-4111-8111-111111111111";

const renderComo = async (
  rol: string,
  parametros: Record<string, string> = {},
) => {
  mocks.contextoActual.mockResolvedValue({
    ayuntamientoId: "motul",
    usuario: { id: "u1", rol },
    origen: "web",
  });
  return renderToStaticMarkup(
    await PaginaDeDetalleDePersona({
      params: Promise.resolve({ id: ID }),
      searchParams: Promise.resolve(parametros),
    }),
  );
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.personaPorId.mockResolvedValue({
    id: ID,
    nombres: "Juan",
    primerApellido: "Poot",
    segundoApellido: null,
    curp: null,
    bajaEn: new Date("2026-11-20T15:00:00Z"),
  });
  mocks.historialDeResidencias.mockResolvedValue([]);
  mocks.listarDomicilios.mockResolvedValue([]);
  mocks.sugerirDuplicados.mockResolvedValue([]);
});

/** S3 de `persona-de-baja-coherente`. */
describe("ficha de una persona dada de baja", () => {
  it("lo dice con la fecha y conserva el historial", async () => {
    const pagina = await renderComo("ADMIN_MUNICIPAL");

    expect(pagina).toContain(
      "Esta persona está dada de baja del padrón desde el 20 nov 2026.",
    );
    expect(pagina).toContain("Historial de residencias");
  });

  it("no ofrece emitir constancia, registrar mudanza ni administrar", async () => {
    const pagina = await renderComo("ADMIN_MUNICIPAL", {
      pestana: "administrar",
    });

    expect(pagina).not.toContain("Emitir constancia");
    expect(pagina).not.toContain("Registrar mudanza");
    expect(pagina).not.toContain("Administrar la ficha");
    expect(pagina).not.toContain("Dar de baja");
    expect(pagina).not.toContain("Su rol no permite");
    expect(mocks.listarDomicilios).not.toHaveBeenCalled();
  });
});
