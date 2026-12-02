import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  contextoDe,
  type GentePorMunicipio,
  sembrarGente,
} from "@/shared/auth/genteDePrueba";
import { NoEncontradoError } from "@/shared/lib/errores";
import {
  limpiar,
  motul,
  owner,
  sembrar,
} from "@/shared/tenancy/municipiosDePrueba";
import { cerrarConexion } from "@/shared/tenancy/withTenant";
import { controlDeCombustible, gestionDeVehiculos } from "./composicion";
import { FolioDeCargaDuplicadoError, KmDeCargaMenorError } from "./domain";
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

describe("folio de una carga", () => {
  it("no se repite en la misma unidad, sin importar mayusculas", async () => {
    const { vehiculoId } = await unidadDePrueba(motul);
    await controlDeCombustible.registrar(
      { vehiculoId, litros: 40, km: 1200, folio: "t-77" },
      operador(),
    );

    await expect(
      controlDeCombustible.registrar(
        { vehiculoId, litros: 40, km: 1200, folio: "T-77" },
        operador(),
      ),
    ).rejects.toThrow(FolioDeCargaDuplicadoError);
  });

  it("dos unidades pueden traer el mismo folio de estaciones distintas", async () => {
    const una = await unidadDePrueba(motul, "U-01");
    const otra = await unidadDePrueba(motul, "U-02");
    const carga = { litros: 40, km: 1200, folio: "T-77" };

    await controlDeCombustible.registrar(
      { ...carga, vehiculoId: una.vehiculoId },
      operador(),
    );
    await controlDeCombustible.registrar(
      { ...carga, vehiculoId: otra.vehiculoId },
      operador(),
    );

    expect(await controlDeCombustible.listar({}, operador())).toHaveLength(2);
  });
});

describe("anular una carga", () => {
  it("deshace un km capturado de mas y libera su folio", async () => {
    const { vehiculoId } = await unidadDePrueba(motul);
    const errada = await controlDeCombustible.registrar(
      { vehiculoId, litros: 40, km: 129_000, folio: "T-9" },
      operador(),
    );

    await controlDeCombustible.anular(errada, admin());
    await controlDeCombustible.registrar(
      { vehiculoId, litros: 40, km: 12_900, folio: "T-9" },
      operador(),
    );
    const [vehiculo] = await gestionDeVehiculos.listar(admin());
    const vigentes = await controlDeCombustible.listar({}, operador());

    expect(vehiculo?.ultimoKm).toBe(12_900);
    expect(vigentes.map((c) => c.km)).toEqual([12_900]);
  });

  it("sin anular, el km de mas bloquea las cargas siguientes", async () => {
    const { vehiculoId } = await unidadDePrueba(motul);
    await controlDeCombustible.registrar(
      { vehiculoId, litros: 40, km: 129_000, folio: "T-9" },
      operador(),
    );

    await expect(
      controlDeCombustible.registrar(
        { vehiculoId, litros: 40, km: 12_900, folio: "T-10" },
        operador(),
      ),
    ).rejects.toThrow(KmDeCargaMenorError);
  });

  it("una carga ya anulada o de otro municipio es no encontrada", async () => {
    const { vehiculoId } = await unidadDePrueba(motul);
    const id = await controlDeCombustible.registrar(
      { vehiculoId, litros: 40, km: 1200, folio: "T-1" },
      operador(),
    );
    await controlDeCombustible.anular(id, admin());

    await expect(controlDeCombustible.anular(id, admin())).rejects.toThrow(
      NoEncontradoError,
    );
    await expect(
      controlDeCombustible.anular(
        id,
        contextoDe(gente, "ticul", "ADMIN_MUNICIPAL"),
      ),
    ).rejects.toThrow(NoEncontradoError);
  });
});
