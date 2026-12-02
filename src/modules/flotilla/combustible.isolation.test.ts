import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  type GentePorMunicipio,
  sembrarGente,
} from "@/shared/auth/genteDePrueba";
import type { AyuntamientoId } from "@/shared/tenancy/ayuntamientoId";
import {
  limpiar,
  motivoDeFalla,
  motul,
  owner,
  sembrar,
  ticul,
} from "@/shared/tenancy/municipiosDePrueba";
import { cerrarConexion, withTenant } from "@/shared/tenancy/withTenant";
import type { VehiculoId } from "./domain";
import { unidadDePrueba } from "./flotillaDePrueba";
import { cargasDeCombustible } from "./infrastructure/esquema";

let gente: GentePorMunicipio;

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

const cargar = (
  ayuntamientoId: AyuntamientoId,
  { vehiculoId, litros = 40 }: { vehiculoId: VehiculoId; litros?: number },
) =>
  withTenant(ayuntamientoId, (tx) =>
    tx
      .insert(cargasDeCombustible)
      .values({
        ayuntamientoId,
        vehiculoId,
        litros,
        km: 1200,
        folio: "T-1001",
        registradoPorUsuarioId:
          gente[ayuntamientoId === motul ? "motul" : "ticul"].OPERADOR,
      })
      .returning({ id: cargasDeCombustible.id }),
  );

describe("aislamiento de las cargas de combustible", () => {
  it("cada municipio solo ve sus cargas", async () => {
    await cargar(motul, await unidadDePrueba(motul));
    const [deTicul] = await cargar(ticul, await unidadDePrueba(ticul));
    if (!deTicul) throw new Error("No se sembro la carga de Ticul.");

    const deMotul = await withTenant(motul, (tx) =>
      tx.select().from(cargasDeCombustible),
    );
    const ajena = await withTenant(motul, (tx) =>
      tx
        .select()
        .from(cargasDeCombustible)
        .where(eq(cargasDeCombustible.id, deTicul.id)),
    );

    expect(deMotul).toHaveLength(1);
    expect(deMotul[0]?.ayuntamientoId).toBe(motul);
    expect(ajena).toEqual([]);
  });

  it("una carga no puede usar el vehiculo de otro municipio", async () => {
    const deTicul = await unidadDePrueba(ticul);

    const motivo = await motivoDeFalla(() => cargar(motul, deTicul));

    expect(motivo).toContain("cargas_de_combustible_vehiculo_tenant_fk");
  });

  it("la aplicacion no corrige ni borra una carga", async () => {
    const [carga] = await cargar(motul, await unidadDePrueba(motul));
    if (!carga) throw new Error("No se sembro la carga.");
    const { id } = carga;

    const alCorregir = await motivoDeFalla(() =>
      withTenant(motul, (tx) =>
        tx
          .update(cargasDeCombustible)
          .set({ litros: 10 })
          .where(eq(cargasDeCombustible.id, id)),
      ),
    );
    const alBorrar = await motivoDeFalla(() =>
      withTenant(motul, (tx) =>
        tx.delete(cargasDeCombustible).where(eq(cargasDeCombustible.id, id)),
      ),
    );

    expect(alCorregir).toContain("permission denied");
    expect(alBorrar).toContain("permission denied");
  });

  it("los litros fuera de rango los rechaza la base", async () => {
    const unidad = await unidadDePrueba(motul);

    const motivo = await motivoDeFalla(() =>
      cargar(motul, { ...unidad, litros: 0 }),
    );

    expect(motivo).toContain("cargas_de_combustible_litros_validos");
  });
});
