import { sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  contextoDe,
  type GentePorMunicipio,
  sembrarGente,
} from "@/shared/auth/genteDePrueba";
import { hoyEnMerida } from "@/shared/lib/fecha";
import {
  limpiar,
  motul,
  owner,
  sembrar,
  ticul,
} from "@/shared/tenancy/municipiosDePrueba";
import { cerrarConexion, withTenant } from "@/shared/tenancy/withTenant";
import { bitacoraDeViajes, consultasDeViajes } from "./composicion";
import type { VehiculoId } from "./domain";
import { unidadDePrueba } from "./flotillaDePrueba";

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

type Unidad = Awaited<ReturnType<typeof unidadDePrueba>>;

async function viaje(unidad: Unidad, kmSalida: number, kmLlegada?: number) {
  const viajeId = await bitacoraDeViajes.salida(
    { ...unidad, motivo: "OBRA_PUBLICA", destino: "Kini", kmSalida },
    operador(),
  );
  if (kmLlegada !== undefined) {
    await bitacoraDeViajes.regreso({ viajeId, kmLlegada }, operador());
  }
  return viajeId;
}

/**
 * Mueve la salida de un viaje al pasado: la hora la pone la base. Bajo el
 * tenant y no como owner, que con FORCE RLS no ve ninguna fila.
 */
const salioHace = (viajeId: string, dias: number) =>
  withTenant(motul, (tx) =>
    tx.execute(sql`UPDATE viajes
      SET sale_en = now() - make_interval(days => ${dias}),
        regresa_en = now() - make_interval(days => ${dias}) + interval '1 hour'
      WHERE id = ${viajeId} AND regresa_en IS NOT NULL`),
  );

describe("historial de viajes contra Postgres", () => {
  it("lista con km recorridos y filtra por unidad y por estado", async () => {
    const p03 = await unidadDePrueba(motul, "P-03");
    const p04 = await unidadDePrueba(motul, "P-04");
    const cerrado = await viaje(p03, 1000, 1042);
    const abierto = await viaje(p04, 1000);

    const todos = await consultasDeViajes.listar({}, operador());
    const deP03 = await consultasDeViajes.listar(
      { vehiculoId: p03.vehiculoId },
      operador(),
    );
    const abiertos = await consultasDeViajes.listar(
      { estado: "abiertos" },
      operador(),
    );
    const cerrados = await consultasDeViajes.listar(
      { estado: "cerrados" },
      operador(),
    );

    expect(todos.map((v) => v.id).sort()).toEqual([abierto, cerrado].sort());
    expect(deP03.map((v) => v.id)).toEqual([cerrado]);
    expect(abiertos.map((v) => v.id)).toEqual([abierto]);
    expect(cerrados.map((v) => v.id)).toEqual([cerrado]);
    expect(cerrados[0]?.kmLlegada).toBe(1042);
  });

  it("filtra por chofer y por dia de salida en Merida", async () => {
    const p03 = await unidadDePrueba(motul, "P-03");
    const viejo = await viaje(p03, 1000, 1010);
    await salioHace(viejo, 40);
    const reciente = await viaje(p03, 1010, 1020);

    const deHoy = await consultasDeViajes.listar(
      { desde: hoyEnMerida(), hasta: hoyEnMerida() },
      operador(),
    );
    const delChofer = await consultasDeViajes.listar(
      { choferId: p03.choferId },
      operador(),
    );

    expect(deHoy.map((v) => v.id)).toEqual([reciente]);
    expect(delChofer.map((v) => v.id)).toEqual([reciente, viejo]);
  });

  it("el dia de salida es el de Merida, no el de UTC", async () => {
    const p03 = await unidadDePrueba(motul, "P-03");
    const deNoche = await viaje(p03, 1000, 1010);
    // 23:30 del 30 de noviembre en Merida ya es 1 de diciembre en UTC.
    await withTenant(motul, (tx) =>
      tx.execute(sql`UPDATE viajes
        SET sale_en = '2026-11-30T23:30:00-06:00',
          regresa_en = '2026-12-01T01:00:00-06:00'
        WHERE id = ${deNoche}`),
    );

    const del30 = await consultasDeViajes.listar(
      { desde: "2026-11-30", hasta: "2026-11-30" },
      operador(),
    );
    const del1 = await consultasDeViajes.listar(
      { desde: "2026-12-01", hasta: "2026-12-01" },
      operador(),
    );

    expect(del30.map((v) => v.id)).toEqual([deNoche]);
    expect(del1).toEqual([]);
  });

  it("la ficha suma los km del mes y trae los ultimos viajes", async () => {
    const p03 = await unidadDePrueba(motul, "P-03");
    const delMesPasado = await viaje(p03, 1000, 1100);
    await salioHace(delMesPasado, 40);
    await viaje(p03, 1100, 1130);
    await viaje(p03, 1130, 1145);
    await viaje(p03, 1145);

    const ficha = await consultasDeViajes.ficha(p03.vehiculoId, operador());

    expect(ficha?.vehiculo.numeroEconomico).toBe("P-03");
    expect(ficha?.vehiculo.ultimoKm).toBe(1145);
    expect(ficha?.kmDelMes).toBe(45);
    expect(ficha?.ultimosViajes).toHaveLength(4);
  });

  it("los viajes y la ficha de otro municipio no se leen", async () => {
    const deTicul = await unidadDePrueba(ticul);
    await bitacoraDeViajes.salida(
      { ...deTicul, motivo: "OBRA_PUBLICA", destino: "Kini", kmSalida: 1000 },
      contextoDe(gente, "ticul", "OPERADOR"),
    );

    expect(await consultasDeViajes.listar({}, operador())).toEqual([]);
    expect(
      await consultasDeViajes.ficha(
        deTicul.vehiculoId as VehiculoId,
        operador(),
      ),
    ).toBeNull();
  });
});
