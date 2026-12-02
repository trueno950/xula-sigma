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
import type { MomentoDeFoto, ViajeId } from "./domain";
import { unidadDePrueba } from "./flotillaDePrueba";
import { fotosDeFlotilla, viajes } from "./infrastructure/esquema";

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

async function viajeDe(ayuntamientoId: AyuntamientoId): Promise<ViajeId> {
  const { vehiculoId, choferId } = await unidadDePrueba(ayuntamientoId);
  const [viaje] = await withTenant(ayuntamientoId, (tx) =>
    tx
      .insert(viajes)
      .values({
        ayuntamientoId,
        vehiculoId,
        choferId,
        motivo: "OBRA_PUBLICA",
        destino: "Kini",
        kmSalida: 1000,
        registradoPorUsuarioId:
          gente[ayuntamientoId === motul ? "motul" : "ticul"].OPERADOR,
      })
      .returning({ id: viajes.id }),
  );
  if (!viaje) throw new Error("No se sembro el viaje.");
  return viaje.id;
}

const fotoDe = (
  ayuntamientoId: AyuntamientoId,
  viajeId: ViajeId,
  cambios: { momento?: MomentoDeFoto; clave?: string } = {},
) =>
  withTenant(ayuntamientoId, (tx) =>
    tx
      .insert(fotosDeFlotilla)
      .values({
        ayuntamientoId,
        viajeId,
        momento: cambios.momento ?? "SALIDA",
        clave:
          cambios.clave ??
          `${ayuntamientoId}/flotilla/${crypto.randomUUID()}.jpg`,
        tipo: "image/jpeg",
      })
      .returning({ id: fotosDeFlotilla.id }),
  );

describe("aislamiento de las fotos de flotilla", () => {
  it("cada municipio solo ve sus fotos", async () => {
    await fotoDe(motul, await viajeDe(motul));
    const [deTicul] = await fotoDe(ticul, await viajeDe(ticul));
    if (!deTicul) throw new Error("No se sembro la foto de Ticul.");

    const deMotul = await withTenant(motul, (tx) =>
      tx.select().from(fotosDeFlotilla),
    );
    const ajena = await withTenant(motul, (tx) =>
      tx
        .select()
        .from(fotosDeFlotilla)
        .where(eq(fotosDeFlotilla.id, deTicul.id)),
    );

    expect(deMotul).toHaveLength(1);
    expect(deMotul[0]?.ayuntamientoId).toBe(motul);
    expect(ajena).toEqual([]);
  });

  it("una foto no puede colgar del viaje de otro municipio", async () => {
    const deTicul = await viajeDe(ticul);

    expect(await motivoDeFalla(() => fotoDe(motul, deTicul))).toContain(
      "fotos_de_flotilla_viaje_tenant_fk",
    );
  });

  it("la clave tiene que ser de la carpeta de flotilla del propio municipio", async () => {
    const viaje = await viajeDe(motul);

    expect(
      await motivoDeFalla(() =>
        fotoDe(motul, viaje, { clave: `${ticul}/flotilla/x.jpg` }),
      ),
    ).toContain("fotos_de_flotilla_clave_del_municipio");
  });

  it("un viaje no lleva foto de ticket ni dos fotos de salida", async () => {
    const viaje = await viajeDe(motul);
    await fotoDe(motul, viaje);

    expect(
      await motivoDeFalla(() =>
        fotoDe(motul, viaje, { momento: "TICKET_DE_CARGA" }),
      ),
    ).toContain("fotos_de_flotilla_de_viaje_o_de_carga");
    expect(await motivoDeFalla(() => fotoDe(motul, viaje))).toContain(
      "fotos_de_flotilla_viaje_momento_idx",
    );
  });

  it("la aplicacion no reemplaza ni borra una foto", async () => {
    const [foto] = await fotoDe(motul, await viajeDe(motul));
    if (!foto) throw new Error("No se sembro la foto.");

    const alCambiar = await motivoDeFalla(() =>
      withTenant(motul, (tx) =>
        tx
          .update(fotosDeFlotilla)
          .set({ tipo: "image/png" })
          .where(eq(fotosDeFlotilla.id, foto.id)),
      ),
    );
    const alBorrar = await motivoDeFalla(() =>
      withTenant(motul, (tx) =>
        tx.delete(fotosDeFlotilla).where(eq(fotosDeFlotilla.id, foto.id)),
      ),
    );

    expect(alCambiar).toContain("permission denied");
    expect(alBorrar).toContain("permission denied");
  });
});
