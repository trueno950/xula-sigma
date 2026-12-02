import type { AyuntamientoId } from "@/shared/tenancy/ayuntamientoId";
import { withTenant } from "@/shared/tenancy/withTenant";
import type { ChoferId, VehiculoId } from "./domain";
import { choferes, vehiculos } from "./infrastructure/esquema";

/** Un vehiculo y un chofer activos del municipio, insertados bajo su RLS. */
export async function unidadDePrueba(
  ayuntamientoId: AyuntamientoId,
  numeroEconomico = "U-01",
): Promise<{ vehiculoId: VehiculoId; choferId: ChoferId }> {
  return withTenant(ayuntamientoId, async (tx) => {
    const [vehiculo] = await tx
      .insert(vehiculos)
      .values({
        ayuntamientoId,
        numeroEconomico,
        placas: "YUC-123",
        descripcion: "Nissan NP300",
        tipo: "CAMIONETA",
        odometroInicial: 1000,
      })
      .returning({ id: vehiculos.id });
    const [chofer] = await tx
      .insert(choferes)
      .values({ ayuntamientoId, nombre: "Jose Can Pech" })
      .returning({ id: choferes.id });
    if (!vehiculo || !chofer) throw new Error("No se sembro la unidad.");
    return { vehiculoId: vehiculo.id, choferId: chofer.id };
  });
}
