import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  contextoDe,
  type GentePorMunicipio,
  sembrarGente,
} from "@/shared/auth/genteDePrueba";
import { NoEncontradoError } from "@/shared/lib/errores";
import { bitacora } from "@/shared/tenancy/esquema";
import {
  limpiar,
  motul,
  owner,
  sembrar,
  ticul,
} from "@/shared/tenancy/municipiosDePrueba";
import { cerrarConexion, withTenant } from "@/shared/tenancy/withTenant";
import {
  bitacoraDeViajes,
  controlDeCombustible,
  gestionDeVehiculos,
} from "./composicion";
import {
  KmDeCargaMenorError,
  KmDeSalidaMenorError,
  VehiculoDeBajaError,
} from "./domain";
import { unidadDePrueba } from "./flotillaDePrueba";

let gente: GentePorMunicipio;
const operador = () => contextoDe(gente, "motul", "OPERADOR");
const admin = () => contextoDe(gente, "motul", "ADMIN_MUNICIPAL");

beforeAll(async () => {
  await sembrar();
  gente = await sembrarGente();
});

beforeEach(async () => {
  await owner`TRUNCATE fotos_de_flotilla, cargas_de_combustible, viajes, vehiculos, choferes`;
});

afterAll(async () => {
  await limpiar();
  await owner.end();
  await cerrarConexion();
});

describe("cargas de combustible contra Postgres", () => {
  it("guarda los litros con decimales y deja traza", async () => {
    const { vehiculoId } = await unidadDePrueba(motul);

    const id = await controlDeCombustible.registrar(
      { vehiculoId, litros: 40.5, km: 1200, folio: "T-1001" },
      operador(),
    );
    const [carga] = await controlDeCombustible.listar({}, operador());
    const traza = await withTenant(motul, (tx) =>
      tx
        .select({ accion: bitacora.accion })
        .from(bitacora)
        .where(eq(bitacora.entidadId, id)),
    );

    expect(carga).toMatchObject({
      id,
      litros: 40.5,
      km: 1200,
      folio: "T-1001",
    });
    expect(traza).toEqual([{ accion: "CARGA_DE_COMBUSTIBLE" }]);
  });

  it("una carga mueve el ultimo km: la salida siguiente no puede traer menos", async () => {
    const unidad = await unidadDePrueba(motul);
    await controlDeCombustible.registrar(
      { vehiculoId: unidad.vehiculoId, litros: 40, km: 1500, folio: "T-1" },
      operador(),
    );

    const [vehiculo] = await gestionDeVehiculos.listar(admin());
    await expect(
      bitacoraDeViajes.salida(
        { ...unidad, motivo: "OBRA_PUBLICA", destino: "Kini", kmSalida: 1400 },
        operador(),
      ),
    ).rejects.toThrow(KmDeSalidaMenorError);
    expect(vehiculo?.ultimoKm).toBe(1500);
  });

  it("no acepta menos km que la llegada del ultimo viaje", async () => {
    const unidad = await unidadDePrueba(motul);
    const viajeId = await bitacoraDeViajes.salida(
      { ...unidad, motivo: "OBRA_PUBLICA", destino: "Kini", kmSalida: 1000 },
      operador(),
    );
    await bitacoraDeViajes.regreso({ viajeId, kmLlegada: 1300 }, operador());

    await expect(
      controlDeCombustible.registrar(
        { vehiculoId: unidad.vehiculoId, litros: 40, km: 1299, folio: "T-2" },
        operador(),
      ),
    ).rejects.toThrow(KmDeCargaMenorError);
  });

  it("una unidad de baja no carga y una de otro municipio es no encontrada", async () => {
    const deBaja = await unidadDePrueba(motul, "U-01");
    await gestionDeVehiculos.darDeBaja(deBaja.vehiculoId, admin());
    const deTicul = await unidadDePrueba(ticul);
    const carga = { litros: 40, km: 1200, folio: "T-3" };

    await expect(
      controlDeCombustible.registrar(
        { ...carga, vehiculoId: deBaja.vehiculoId },
        operador(),
      ),
    ).rejects.toThrow(VehiculoDeBajaError);
    await expect(
      controlDeCombustible.registrar(
        { ...carga, vehiculoId: deTicul.vehiculoId },
        operador(),
      ),
    ).rejects.toThrow(NoEncontradoError);
  });

  it("el listado y la ficha dan el rendimiento de las cargas guardadas", async () => {
    const { vehiculoId } = await unidadDePrueba(motul);
    for (const [km, litros] of [
      [1000, 40],
      [1400, 40],
      [1640, 40],
    ] as const) {
      await controlDeCombustible.registrar(
        { vehiculoId, litros, km, folio: `T-${km}` },
        operador(),
      );
    }

    const listado = await controlDeCombustible.listar(
      { vehiculoId },
      operador(),
    );
    const ficha = await controlDeCombustible.deVehiculo(vehiculoId, operador());

    expect(listado.map((c) => c.rendimiento)).toEqual([6, 10, null]);
    expect(ficha.rendimientoPromedio).toBe(8);
  });
});
