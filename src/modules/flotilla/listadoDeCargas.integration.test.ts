import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  contextoDe,
  type GentePorMunicipio,
  sembrarGente,
} from "@/shared/auth/genteDePrueba";
import {
  limpiar,
  motul,
  owner,
  sembrar,
} from "@/shared/tenancy/municipiosDePrueba";
import { cerrarConexion, withTenant } from "@/shared/tenancy/withTenant";
import { controlDeCombustible } from "./composicion";
import type { VehiculoId } from "./domain";
import { unidadDePrueba } from "./flotillaDePrueba";
import { cargasDeCombustible } from "./infrastructure/esquema";

let gente: GentePorMunicipio;
const operador = () => contextoDe(gente, "motul", "OPERADOR");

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

/** Una carga con su hora puesta a mano, bajo el RLS del municipio. */
const cargaEn = (vehiculoId: VehiculoId, km: number, cargadaEn: Date) =>
  withTenant(motul, (tx) =>
    tx.insert(cargasDeCombustible).values({
      ayuntamientoId: motul,
      vehiculoId,
      litros: 40,
      km,
      folio: `T-${km}`,
      cargadaEn,
      registradoPorUsuarioId: gente.motul.OPERADOR,
    }),
  );

describe("listado de cargas contra Postgres", () => {
  it("el dia de la carga es el de Merida, no el de UTC", async () => {
    const { vehiculoId } = await unidadDePrueba(motul);
    // 05:30 UTC del 1 de diciembre son las 23:30 del 30 de noviembre en Merida.
    await cargaEn(vehiculoId, 1200, new Date("2026-12-01T05:30:00Z"));

    const hastaElTreinta = await controlDeCombustible.listar(
      { hasta: "2026-11-30" },
      operador(),
    );
    const desdeElUno = await controlDeCombustible.listar(
      { desde: "2026-12-01" },
      operador(),
    );

    expect(hastaElTreinta.map((c) => c.diaDeCarga)).toEqual(["2026-11-30"]);
    expect(desdeElUno).toEqual([]);
  });

  it("el filtro por unidad no mezcla el rendimiento de otra", async () => {
    const una = await unidadDePrueba(motul, "U-01");
    const otra = await unidadDePrueba(motul, "U-02");
    await cargaEn(una.vehiculoId, 1000, new Date("2026-11-01T15:00:00Z"));
    await cargaEn(otra.vehiculoId, 1100, new Date("2026-11-02T15:00:00Z"));
    await cargaEn(una.vehiculoId, 1400, new Date("2026-11-03T15:00:00Z"));

    const ficha = await controlDeCombustible.deVehiculo(
      una.vehiculoId,
      operador(),
    );

    expect(ficha.cargas.map((c) => c.km)).toEqual([1400, 1000]);
    expect(ficha.rendimientoPromedio).toBe(10);
  });
});
