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
import { cargasDeCombustible, viajes } from "./infrastructure/esquema";

/**
 * S5 y S6 de `captura-de-chofer`: un viaje o una carga los registra un
 * usuario del panel **o** un chofer desde el QR, exactamente uno, y el chofer
 * es del mismo municipio.
 */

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

type Autor = {
  registradoPorUsuarioId?: string | null;
  registradoPorChoferId?: ChoferId | null;
};
type Unidad = { vehiculoId: VehiculoId; choferId: ChoferId };

const salir = (ayuntamientoId: AyuntamientoId, unidad: Unidad, autor: Autor) =>
  withTenant(ayuntamientoId, (tx) =>
    tx.insert(viajes).values({
      ayuntamientoId,
      ...unidad,
      motivo: "OBRA_PUBLICA",
      destino: "Kini",
      kmSalida: 1000,
      ...autor,
    }),
  );

const cargar = (
  ayuntamientoId: AyuntamientoId,
  { vehiculoId }: Unidad,
  autor: Autor,
) =>
  withTenant(ayuntamientoId, (tx) =>
    tx.insert(cargasDeCombustible).values({
      ayuntamientoId,
      vehiculoId,
      litros: 40,
      km: 1300,
      folio: "T-1",
      ...autor,
    }),
  );

describe("quien registro un viaje o una carga", () => {
  it("un chofer del municipio registra sin usuario", async () => {
    const unidad = await unidadDePrueba(motul);
    const autor = { registradoPorChoferId: unidad.choferId };

    await salir(motul, unidad, autor);
    await cargar(motul, unidad, autor);

    const [viaje] = await withTenant(motul, (tx) => tx.select().from(viajes));
    expect(viaje?.registradoPorChoferId).toBe(unidad.choferId);
    expect(viaje?.registradoPorUsuarioId).toBeNull();
  });

  it("sin autor o con los dos, no se guarda", async () => {
    const unidad = await unidadDePrueba(motul);
    const ambos = {
      registradoPorUsuarioId: gente.motul.OPERADOR,
      registradoPorChoferId: unidad.choferId,
    };

    for (const autor of [{}, ambos]) {
      expect(await motivoDeFalla(() => salir(motul, unidad, autor))).toContain(
        "viajes_un_autor",
      );
      expect(await motivoDeFalla(() => cargar(motul, unidad, autor))).toContain(
        "cargas_de_combustible_un_autor",
      );
    }
  });

  it("un chofer de otro municipio no registra", async () => {
    const deMotul = await unidadDePrueba(motul);
    const deTicul = await unidadDePrueba(ticul, "T-01");
    const ajeno = { registradoPorChoferId: deTicul.choferId };

    expect(await motivoDeFalla(() => salir(motul, deMotul, ajeno))).toContain(
      "viajes_registrado_por_chofer_tenant_fk",
    );
    expect(await motivoDeFalla(() => cargar(motul, deMotul, ajeno))).toContain(
      "cargas_de_combustible_registrado_por_chofer_tenant_fk",
    );
  });
});
