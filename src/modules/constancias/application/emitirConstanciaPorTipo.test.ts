import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ContextoActual } from "@/shared/auth/contexto";
import { NoEncontradoError, ValidacionError } from "@/shared/lib/errores";
import { TitularDadoDeBajaError } from "../domain";
import type { ContadorDeFolios, RepositorioDeConstancias } from "./puertos";
import type {
  LecturaDeDirecciones,
  LecturaDeTitularesParaEmitir,
  RepositorioDeDocumentos,
} from "./puertosDeLectura";

/**
 * Los tipos nuevos de `constancias-tipos` (S2 y S5). El orden de las
 * lecturas y el contador ya lo prueba `emitirConstancia.test.ts`; aca se
 * prueba que cada tipo guarda su folio, su version y su detalle, y que un
 * detalle invalido no llega a tocar el contador.
 */
const withTenantMock = vi.hoisted(() => vi.fn());

vi.mock("@/shared/tenancy/withTenant", () => ({ withTenant: withTenantMock }));
vi.mock("@/shared/tenancy/bitacora", () => ({ registrar: vi.fn() }));

const { crearEmitirConstancia } = await import("./emitirConstancia");

const contexto: ContextoActual = {
  ayuntamientoId: "motul" as ContextoActual["ayuntamientoId"],
  usuario: { id: "usuario-1", rol: "OPERADOR" },
  origen: "web",
};

const titularId = "11111111-1111-4111-8111-111111111111";
const dependienteId = "22222222-2222-4222-8222-222222222222";

const repositorio = { guardar: vi.fn() } as unknown as RepositorioDeConstancias;
const contador: ContadorDeFolios = { siguiente: vi.fn() };
const documentos: RepositorioDeDocumentos = {
  leer: vi.fn(),
  escribir: vi.fn(),
};
const titulares: LecturaDeTitularesParaEmitir = {
  porId: vi.fn(),
  bloquear: vi.fn(),
};
const direcciones: LecturaDeDirecciones = { vigenteDe: vi.fn() };

const emitir = crearEmitirConstancia(
  repositorio,
  contador,
  documentos,
  () => titulares,
  () => direcciones,
);

const origen = (lugarDeNacimiento: string, fechaDeNacimiento: string) => ({
  tipo: "ORIGEN",
  lugarDeNacimiento,
  fechaDeNacimiento,
});

const guardado = () => vi.mocked(repositorio.guardar).mock.calls[0]?.[1];

beforeEach(() => {
  vi.clearAllMocks();
  withTenantMock.mockImplementation(
    (_id: unknown, trabajo: (tx: unknown) => unknown) => trabajo({}),
  );
  vi.mocked(titulares.porId).mockImplementation(async (id) =>
    id === titularId
      ? { nombreCompleto: "Juan Poot", bajaEn: null }
      : id === dependienteId
        ? { nombreCompleto: "Ana Poot", bajaEn: null }
        : null,
  );
  vi.mocked(titulares.bloquear).mockResolvedValue({ dadoDeBaja: false });
  vi.mocked(direcciones.vigenteDe).mockResolvedValue({
    texto: "Calle 20 #10",
    residenciaId: "residencia-1",
    desdeEn: "2024-01-01",
  });
  vi.mocked(documentos.leer).mockResolvedValue({
    firmanteNombre: "Maria Poot",
    firmanteCargo: "Secretaria Municipal",
  });
  vi.mocked(contador.siguiente).mockResolvedValue(7);
});

describe("emitirConstancia por tipo", () => {
  it("sin tipo emite vecindad con la hoja oficial", async () => {
    await emitir(titularId, contexto);

    expect(guardado()?.tipo).toBe("VECINDAD");
    expect(guardado()?.plantillaVersion).toBe("vecindad-v2");
  });

  it("residencia lleva su prefijo, su serie y ningun detalle", async () => {
    await emitir(titularId, contexto, { tipo: "RESIDENCIA" });

    expect(contador.siguiente).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ tipo: "RESIDENCIA" }),
    );
    expect(guardado()?.folio).toMatch(/^RES-\d{4}-000007$/);
    expect(guardado()?.plantillaVersion).toBe("residencia-v1");
    expect(guardado()?.datos).not.toHaveProperty("detalle");
  });

  it("origen congela la localidad y la fecha de nacimiento", async () => {
    await emitir(titularId, contexto, {
      tipo: "ORIGEN",
      lugarDeNacimiento: "  Kantirix ",
      fechaDeNacimiento: "1990-07-04",
    });

    expect(guardado()?.folio).toMatch(/^ORI-/);
    expect(guardado()?.datos.detalle).toEqual({
      tipo: "ORIGEN",
      lugarDeNacimiento: "Kantirix",
      fechaDeNacimiento: "1990-07-04",
    });
  });

  it("bajos recursos congela el fin elegido", async () => {
    await emitir(titularId, contexto, {
      tipo: "BAJOS_RECURSOS",
      fin: "SERVICIOS_DE_SALUD",
    });

    expect(guardado()?.datos.detalle).toEqual({
      tipo: "BAJOS_RECURSOS",
      fin: "SERVICIOS_DE_SALUD",
    });
  });

  it("dependencia congela el nombre del dependiente y el parentesco", async () => {
    await emitir(titularId, contexto, {
      tipo: "DEPENDENCIA_ECONOMICA",
      dependienteId,
      parentesco: "HIJO",
    });

    expect(guardado()?.folio).toMatch(/^DEP-/);
    expect(guardado()?.datos.detalle).toEqual({
      tipo: "DEPENDENCIA_ECONOMICA",
      dependiente: { personaId: dependienteId, nombreCompleto: "Ana Poot" },
      parentesco: "HIJO",
    });
  });

  it("un dependiente de otro municipio o inexistente es un 404", async () => {
    await expect(
      emitir(titularId, contexto, {
        tipo: "DEPENDENCIA_ECONOMICA",
        dependienteId: "33333333-3333-4333-8333-333333333333",
        parentesco: "HIJO",
      }),
    ).rejects.toBeInstanceOf(NoEncontradoError);
    expect(contador.siguiente).not.toHaveBeenCalled();
  });

  it("un dependiente dado de baja no se nombra en una constancia", async () => {
    vi.mocked(titulares.porId).mockImplementation(async (id) => ({
      nombreCompleto: "X",
      bajaEn: id === dependienteId ? new Date() : null,
    }));

    await expect(
      emitir(titularId, contexto, {
        tipo: "DEPENDENCIA_ECONOMICA",
        dependienteId,
        parentesco: "HIJO",
      }),
    ).rejects.toBeInstanceOf(TitularDadoDeBajaError);
  });

  it.each([
    [
      "el titular como su propio dependiente",
      {
        tipo: "DEPENDENCIA_ECONOMICA",
        dependienteId: titularId,
        parentesco: "HIJO",
      },
    ],
    ["un nacimiento en el futuro", origen("Tepakán", "2999-01-01")],
    ["una fecha que no existe", origen("Tepakán", "1990-02-30")],
    ["una localidad vacia", origen(" ", "1990-01-01")],
    ["un fin fuera del catalogo", { tipo: "BAJOS_RECURSOS", fin: "OTRO" }],
    ["un tipo que no existe", { tipo: "BUENA_CONDUCTA" }],
  ])("rechaza %s sin tocar el contador", async (_caso, solicitud) => {
    await expect(
      emitir(titularId, contexto, solicitud as never),
    ).rejects.toBeInstanceOf(ValidacionError);
    expect(contador.siguiente).not.toHaveBeenCalled();
  });
});
