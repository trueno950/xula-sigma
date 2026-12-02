import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ContextoActual } from "@/shared/auth/contexto";
import { NoAutorizadoError, NoEncontradoError } from "@/shared/lib/errores";
import {
  type ChoferId,
  PinInvalidoError,
  type VehiculoId,
  ViajeAbiertoError,
} from "../domain";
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
const datosDeVehiculo = {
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
  asignarPin: vi.fn(),
  porId: vi.fn(),
  listar: vi.fn(),
} satisfies RepositorioDeChoferes;
const gestion = crearGestionDeVehiculos(vehiculos);
const hashDePin = vi.fn(async (pin: string) => `hash-de-${pin}`);
const gestionDeChoferes = crearGestionDeChoferes(choferes, hashDePin);

beforeEach(() => {
  vi.clearAllMocks();
  withTenantMock.mockImplementation(
    (_id: unknown, trabajo: (tx: unknown) => unknown) => trabajo({}),
  );
});

describe("vehiculos", () => {
  it("el alta guarda en el municipio de la sesion y deja traza con el id", async () => {
    vehiculos.crear.mockResolvedValue(VEHICULO);

    const id = await gestion.alta(datosDeVehiculo, ADMIN);

    expect(id).toBe(VEHICULO);
    expect(vehiculos.crear).toHaveBeenCalledWith(
      {},
      { ...datosDeVehiculo, ayuntamientoId: ADMIN.ayuntamientoId },
    );
    expect(registrarMock).toHaveBeenCalledWith(
      {},
      expect.objectContaining({
        accion: "ALTA_DE_VEHICULO",
        entidad: "vehiculos",
        entidadId: VEHICULO,
        actor: "usuario-1",
      }),
    );
  });

  it.each(["OPERADOR", "CONSULTA", "SUPER_ADMIN"] as const)(
    "%s no da de alta ni de baja vehiculos",
    async (rol) => {
      await expect(
        gestion.alta(datosDeVehiculo, contextoCon(rol)),
      ).rejects.toThrow(NoAutorizadoError);
      await expect(
        gestion.darDeBaja(VEHICULO, contextoCon(rol)),
      ).rejects.toThrow(NoAutorizadoError);
      expect(withTenantMock).not.toHaveBeenCalled();
    },
  );

  it("la baja de un vehiculo en viaje se rechaza y no deja traza", async () => {
    vehiculos.darDeBaja.mockResolvedValue("en-viaje");

    await expect(gestion.darDeBaja(VEHICULO, ADMIN)).rejects.toThrow(
      ViajeAbiertoError,
    );
    expect(registrarMock).not.toHaveBeenCalled();
  });

  it("la baja de un vehiculo que no esta activo en el municipio es no encontrado", async () => {
    vehiculos.darDeBaja.mockResolvedValue("no-encontrado");

    await expect(gestion.darDeBaja(VEHICULO, ADMIN)).rejects.toThrow(
      NoEncontradoError,
    );
  });

  it("la baja deja traza", async () => {
    vehiculos.darDeBaja.mockResolvedValue("dado-de-baja");

    await gestion.darDeBaja(VEHICULO, ADMIN);

    expect(registrarMock).toHaveBeenCalledWith(
      {},
      expect.objectContaining({
        accion: "BAJA_DE_VEHICULO",
        entidadId: VEHICULO,
      }),
    );
  });

  it("cualquier rol del municipio lee el listado", async () => {
    vehiculos.listar.mockResolvedValue([]);

    await expect(gestion.listar(contextoCon("CONSULTA"))).resolves.toEqual([]);
  });
});

describe("choferes", () => {
  it("el alta deja traza y solo la hace el administrador", async () => {
    choferes.crear.mockResolvedValue(CHOFER);

    await gestionDeChoferes.alta(
      { nombre: "Jose Can", licenciaVence: null },
      ADMIN,
    );

    expect(registrarMock).toHaveBeenCalledWith(
      {},
      expect.objectContaining({
        accion: "ALTA_DE_CHOFER",
        entidad: "choferes",
        entidadId: CHOFER,
      }),
    );
    await expect(
      gestionDeChoferes.alta(
        { nombre: "Jose Can", licenciaVence: null },
        contextoCon("OPERADOR"),
      ),
    ).rejects.toThrow(NoAutorizadoError);
  });

  it("la baja de un chofer que no esta activo es no encontrado", async () => {
    choferes.darDeBaja.mockResolvedValue(false);

    await expect(gestionDeChoferes.darDeBaja(CHOFER, ADMIN)).rejects.toThrow(
      NoEncontradoError,
    );
  });
});

describe("PIN del chofer", () => {
  it("guarda el hash del PIN limpio, nunca el PIN", async () => {
    choferes.asignarPin.mockResolvedValue(true);

    await gestionDeChoferes.asignarPin(CHOFER, " 4815 ", ADMIN);

    expect(hashDePin).toHaveBeenCalledWith("4815");
    expect(choferes.asignarPin).toHaveBeenCalledWith(
      {},
      CHOFER,
      "hash-de-4815",
    );
  });

  it("sin permiso o con un PIN facil no hashea ni abre transaccion", async () => {
    await expect(
      gestionDeChoferes.asignarPin(CHOFER, "4815", contextoCon("OPERADOR")),
    ).rejects.toThrow(NoAutorizadoError);
    await expect(
      gestionDeChoferes.asignarPin(CHOFER, "1111", ADMIN),
    ).rejects.toThrow(PinInvalidoError);

    expect(hashDePin).not.toHaveBeenCalled();
    expect(withTenantMock).not.toHaveBeenCalled();
  });
});
