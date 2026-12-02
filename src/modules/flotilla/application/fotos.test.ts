import { beforeEach, describe, expect, it, vi } from "vitest";
import { crearAlmacenEnMemoria } from "@/shared/almacen/almacenEnMemoria";
import type { ContextoActual } from "@/shared/auth/contexto";
import type { TransaccionTenant } from "@/shared/tenancy/withTenant";
import {
  type CargaId,
  type FotoId,
  FotoInvalidaError,
  FotoNoGuardadaError,
  type ViajeId,
} from "../domain";
import type { RepositorioDeFotos } from "./puertosDeFotos";

/** El repositorio es un doble: la transaccion no se usa. */
const TX = {} as TransaccionTenant;

const withTenantMock = vi.hoisted(() => vi.fn());
vi.mock("@/shared/tenancy/withTenant", () => ({ withTenant: withTenantMock }));

const { crearFotosDeFlotilla, revisarFotos } = await import("./fotos");

const MOTUL =
  "11111111-1111-4111-8111-111111111111" as ContextoActual["ayuntamientoId"];
const VIAJE = "55555555-5555-4555-8555-555555555555" as ViajeId;
const FOTO = "66666666-6666-4666-8666-666666666666" as FotoId;
const JPEG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 1, 2]);
const contexto: ContextoActual = {
  ayuntamientoId: MOTUL,
  usuario: { id: "usuario-1", rol: "CONSULTA" },
  origen: "web",
};

const repositorio = {
  insertar: vi.fn(),
  porId: vi.fn(),
} satisfies RepositorioDeFotos;
let almacen = crearAlmacenEnMemoria();
let fotos = crearFotosDeFlotilla({
  almacen,
  repositorio,
  nuevoId: () => "abc",
});

beforeEach(() => {
  vi.resetAllMocks();
  withTenantMock.mockImplementation(
    (_id: unknown, trabajo: (tx: unknown) => unknown) => trabajo({}),
  );
  almacen = crearAlmacenEnMemoria();
  fotos = crearFotosDeFlotilla({ almacen, repositorio, nuevoId: () => "abc" });
});

describe("revisarFotos", () => {
  it("toma el tipo de la firma y descarta los momentos sin foto", () => {
    expect(revisarFotos({ SALIDA: JPEG, REGRESO: undefined })).toEqual([
      { momento: "SALIDA", bytes: JPEG, tipo: "image/jpeg", extension: "jpg" },
    ]);
  });

  it("una foto que no es imagen rechaza la captura entera, con su motivo", () => {
    const pdf = new TextEncoder().encode("%PDF");
    expect(() => revisarFotos({ SALIDA: pdf })).toThrow(FotoInvalidaError);
    try {
      revisarFotos({ SALIDA: pdf });
    } catch (error) {
      expect(error).toMatchObject({ motivo: "NO_ES_IMAGEN" });
    }
  });
});

describe("guardar las fotos de una captura", () => {
  it("sube cada foto a la carpeta de flotilla del municipio y la registra", async () => {
    await fotos.guardar(TX, {
      ayuntamientoId: MOTUL,
      destino: { viajeId: VIAJE },
      fotos: revisarFotos({ SALIDA: JPEG }),
    });

    const clave = `${MOTUL}/flotilla/abc.jpg`;
    expect(almacen.guardados.get(clave)).toEqual({
      bytes: JPEG,
      tipo: "image/jpeg",
    });
    expect(repositorio.insertar).toHaveBeenCalledWith(
      {},
      {
        ayuntamientoId: MOTUL,
        viajeId: VIAJE,
        momento: "SALIDA",
        clave,
        tipo: "image/jpeg",
      },
    );
  });

  it("si el almacen falla, la captura se cae con un error propio y no registra la foto", async () => {
    almacen.fallarEnGuardar();

    await expect(
      fotos.guardar(TX, {
        ayuntamientoId: MOTUL,
        destino: { cargaId: VIAJE as unknown as CargaId },
        fotos: revisarFotos({ ODOMETRO_DE_CARGA: JPEG }),
      }),
    ).rejects.toBeInstanceOf(FotoNoGuardadaError);
    expect(repositorio.insertar).not.toHaveBeenCalled();
  });
});

describe("leer una foto", () => {
  it("entrega los bytes y el tipo de una foto del municipio", async () => {
    const clave = `${MOTUL}/flotilla/abc.jpg`;
    await almacen.guardar(clave, JPEG, "image/jpeg");
    repositorio.porId.mockResolvedValue({ clave, tipo: "image/jpeg" });

    await expect(fotos.leer(FOTO, contexto)).resolves.toEqual({
      bytes: JPEG,
      tipo: "image/jpeg",
    });
  });

  it("una foto de otro municipio o inexistente es null, no un error", async () => {
    repositorio.porId.mockResolvedValue(null);

    await expect(fotos.leer(FOTO, contexto)).resolves.toBeNull();
  });
});
