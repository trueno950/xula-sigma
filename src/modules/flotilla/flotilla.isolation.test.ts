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
import type { ChoferId, VehiculoId } from "./domain";
import { unidadDePrueba } from "./flotillaDePrueba";
import { choferes, vehiculos, viajes } from "./infrastructure/esquema";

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

type Salida = {
  ayuntamientoId: AyuntamientoId;
  vehiculoId: VehiculoId;
  choferId: ChoferId;
  kmSalida?: number;
};

const salir = ({
  ayuntamientoId,
  vehiculoId,
  choferId,
  kmSalida = 1000,
}: Salida) =>
  withTenant(ayuntamientoId, (tx) =>
    tx
      .insert(viajes)
      .values({
        ayuntamientoId,
        vehiculoId,
        choferId,
        motivo: "OBRA_PUBLICA",
        destino: "Merida",
        kmSalida,
        registradoPorUsuarioId:
          gente[ayuntamientoId === motul ? "motul" : "ticul"].OPERADOR,
      })
      .returning({ id: viajes.id }),
  );

describe("aislamiento de flotilla", () => {
  it("cada municipio solo ve sus vehiculos, choferes y viajes", async () => {
    const deMotul = await unidadDePrueba(motul);
    const deTicul = await unidadDePrueba(ticul);
    await salir({ ayuntamientoId: motul, ...deMotul });
    await salir({ ayuntamientoId: ticul, ...deTicul });

    const [v, c, j] = await withTenant(motul, (tx) =>
      Promise.all([
        tx.select().from(vehiculos),
        tx.select().from(choferes),
        tx.select().from(viajes),
      ]),
    );

    for (const filas of [v, c, j]) {
      expect(filas).toHaveLength(1);
      expect(filas[0]?.ayuntamientoId).toBe(motul);
    }
  });

  it("un vehiculo de otro municipio equivale a no encontrado", async () => {
    const deTicul = await unidadDePrueba(ticul);

    const filas = await withTenant(motul, (tx) =>
      tx.select().from(vehiculos).where(eq(vehiculos.id, deTicul.vehiculoId)),
    );

    expect(filas).toEqual([]);
  });

  it("un viaje no puede usar el vehiculo ni el chofer de otro municipio", async () => {
    const deMotul = await unidadDePrueba(motul);
    const deTicul = await unidadDePrueba(ticul);

    const conVehiculoAjeno = await motivoDeFalla(() =>
      salir({
        ayuntamientoId: motul,
        ...deMotul,
        vehiculoId: deTicul.vehiculoId,
      }),
    );
    const conChoferAjeno = await motivoDeFalla(() =>
      salir({ ayuntamientoId: motul, ...deMotul, choferId: deTicul.choferId }),
    );

    expect(conVehiculoAjeno).toContain("viajes_vehiculo_tenant_fk");
    expect(conChoferAjeno).toContain("viajes_chofer_tenant_fk");
  });
});

describe("restricciones de la base sobre los viajes", () => {
  it("un vehiculo no tiene dos viajes abiertos", async () => {
    const unidad = await unidadDePrueba(motul);
    await salir({ ayuntamientoId: motul, ...unidad });

    const motivo = await motivoDeFalla(() =>
      salir({ ayuntamientoId: motul, ...unidad }),
    );

    expect(motivo).toContain("viajes_uno_abierto_idx");
  });

  it("el regreso no puede traer menos km que la salida", async () => {
    const unidad = await unidadDePrueba(motul);
    const [viaje] = await salir({
      ayuntamientoId: motul,
      ...unidad,
      kmSalida: 1500,
    });
    if (!viaje) throw new Error("No se registro la salida.");

    const motivo = await motivoDeFalla(() =>
      withTenant(motul, (tx) =>
        tx
          .update(viajes)
          .set({ kmLlegada: 1499, regresaEn: new Date() })
          .where(eq(viajes.id, viaje.id)),
      ),
    );

    expect(motivo).toContain("viajes_km_llegada_valido");
  });

  it("dos vehiculos activos no comparten numero economico, sin importar mayusculas", async () => {
    await unidadDePrueba(motul, "u-07");

    const motivo = await motivoDeFalla(() => unidadDePrueba(motul, "U-07"));

    expect(motivo).toContain("vehiculos_numero_activo_idx");
  });
});
