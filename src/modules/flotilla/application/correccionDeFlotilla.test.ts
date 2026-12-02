import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ContextoActual } from "@/shared/auth/contexto";
import { NoAutorizadoError, NoEncontradoError } from "@/shared/lib/errores";
import type { ChoferId, VehiculoId } from "../domain";
import type { RepositorioDeChoferes, RepositorioDeVehiculos } from "./puertos";

const withTenantMock = vi.hoisted(() => vi.fn());
const registrarMock = vi.hoisted(() => vi.fn());
vi.mock("@/shared/tenancy/withTenant", () => ({ withTenant: withTenantMock }));
vi.mock("@/shared/tenancy/bitacora", () => ({ registrar: registrarMock }));

const { crearGestionDeChoferes, crearGestionDeVehiculos } = await import(
  "./index"
);

const contextoCon = (
  rol: ContextoActual["usuario"]["rol"],
): ContextoActual => ({
  ayuntamientoId:
    "11111111-1111-4111-8111-111111111111" as ContextoActual["ayuntamientoId"],
  usuario: { id: "usuario-1", rol },
  origen: "web",
});
const ADMIN = contextoCon("ADMIN_MUNICIPAL");
const VEHICULO = "33333333-3333-4333-8333-333333333333" as VehiculoId;
const CHOFER = "44444444-4444-4444-8444-444444444444" as ChoferId;
const _datosDeVehiculo = {
  numeroEconomico: "U-01",
  placas: "YUC-123",
  descripcion: "Nissan NP300",
  tipo: "CAMIONETA" as const,
  odometroInicial: 1000,
};

const vehiculos = {
  crear: vi.fn(),
  darDeBaja: vi.fn(),
  corregir: vi.fn(),
  listar: vi.fn(),
} satisfies RepositorioDeVehiculos;
const choferes = {
  crear: vi.fn(),
  darDeBaja: vi.fn(),
  corregir: vi.fn(),
  porId: vi.fn(),
  listar: vi.fn(),
} satisfies RepositorioDeChoferes;
const gestion = crearGestionDeVehiculos(vehiculos);
const gestionDeChoferes = crearGestionDeChoferes(choferes);

beforeEach(() => {
  vi.clearAllMocks();
  withTenantMock.mockImplementation(
    (_id: unknown, trabajo: (tx: unknown) => unknown) => trabajo({}),
  );
});

describe("correccion", () => {
  const correccion = {
    numeroEconomico: "U-02",
    placas: "YUC-999",
    descripcion: "Ford Ranger",
    tipo: "CAMIONETA" as const,
  };

  it("corrige un vehiculo activo sin tocar su odometro y deja traza", async () => {
    vehiculos.corregir.mockResolvedValue(true);

    await gestion.corregir(VEHICULO, correccion, ADMIN);

    expect(vehiculos.corregir).toHaveBeenCalledWith({}, VEHICULO, correccion);
    expect(registrarMock).toHaveBeenCalledWith(
      {},
      expect.objectContaining({
        accion: "CORRECCION_DE_VEHICULO",
        entidad: "vehiculos",
        entidadId: VEHICULO,
      }),
    );
  });

  it("un vehiculo que no esta activo en el municipio es no encontrado", async () => {
    vehiculos.corregir.mockResolvedValue(false);

    await expect(gestion.corregir(VEHICULO, correccion, ADMIN)).rejects.toThrow(
      NoEncontradoError,
    );
    expect(registrarMock).not.toHaveBeenCalled();
  });

  it("corrige un chofer y deja traza; si no esta activo es no encontrado", async () => {
    const datos = { nombre: "Jose Can Pech", licenciaVence: "2027-05-01" };
    choferes.corregir.mockResolvedValueOnce(true).mockResolvedValueOnce(false);

    await gestionDeChoferes.corregir(CHOFER, datos, ADMIN);
    await expect(
      gestionDeChoferes.corregir(CHOFER, datos, ADMIN),
    ).rejects.toThrow(NoEncontradoError);

    expect(registrarMock).toHaveBeenCalledTimes(1);
    expect(registrarMock).toHaveBeenCalledWith(
      {},
      expect.objectContaining({
        accion: "CORRECCION_DE_CHOFER",
        entidadId: CHOFER,
      }),
    );
  });

  it.each(["OPERADOR", "CONSULTA", "SUPER_ADMIN"] as const)(
    "%s no corrige vehiculos ni choferes",
    async (rol) => {
      await expect(
        gestion.corregir(VEHICULO, correccion, contextoCon(rol)),
      ).rejects.toThrow(NoAutorizadoError);
      await expect(
        gestionDeChoferes.corregir(
          CHOFER,
          { nombre: "X Y", licenciaVence: null },
          contextoCon(rol),
        ),
      ).rejects.toThrow(NoAutorizadoError);
      expect(vehiculos.corregir).not.toHaveBeenCalled();
      expect(choferes.corregir).not.toHaveBeenCalled();
    },
  );
});
