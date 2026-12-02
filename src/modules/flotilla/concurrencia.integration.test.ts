import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  contextoDe,
  type GentePorMunicipio,
  sembrarGente,
} from "@/shared/auth/genteDePrueba";
import {
  enTransaccionParalela,
  limpiar,
  motul,
  owner,
  sembrar,
} from "@/shared/tenancy/municipiosDePrueba";
import { cerrarConexion } from "@/shared/tenancy/withTenant";
import { bitacoraDeViajes, gestionDeVehiculos } from "./composicion";
import { ViajeAbiertoError } from "./domain";
import { unidadDePrueba } from "./flotillaDePrueba";

let gente: GentePorMunicipio;
const admin = () => contextoDe(gente, "motul", "ADMIN_MUNICIPAL");

beforeAll(async () => {
  await sembrar();
  gente = await sembrarGente();
});

beforeEach(async () => {
  await owner`TRUNCATE viajes, vehiculos, choferes`;
});

afterAll(async () => {
  await limpiar();
  await owner.end();
  await cerrarConexion();
});

/**
 * Una salida que tomo la fila del vehiculo y abrio su viaje, sin confirmar
 * todavia. `soltar` hace el COMMIT: hasta entonces, quien pida la misma
 * fila con FOR UPDATE espera.
 */
async function salidaEnCurso(
  unidad: Awaited<ReturnType<typeof unidadDePrueba>>,
) {
  let soltar = () => {};
  const liberada = new Promise<void>((resolver) => {
    soltar = resolver;
  });
  let avisar = () => {};
  let fallar: (error: unknown) => void = () => {};
  const tomada = new Promise<void>((resolver, rechazar) => {
    avisar = resolver;
    fallar = rechazar;
  });
  const registradoPor = admin().usuario.id;

  const transaccion = enTransaccionParalela(motul, async (tx) => {
    await tx`SELECT id FROM vehiculos WHERE id = ${unidad.vehiculoId} FOR UPDATE`;
    await tx`INSERT INTO viajes (ayuntamiento_id, vehiculo_id, chofer_id,
        registrado_por_usuario_id, motivo, destino, km_salida)
      VALUES (${motul}, ${unidad.vehiculoId}, ${unidad.choferId},
        ${registradoPor}, 'OBRA_PUBLICA', 'Kini', 1000)`;
    avisar();
    await liberada;
  });
  // Si la siembra falla antes de avisar, el test cae con la causa real en
  // vez de colgarse hasta el timeout.
  transaccion.catch(fallar);
  await tomada;
  return { soltar, transaccion };
}

/**
 * Espera a que la operacion concurrente este de verdad bloqueada en el lock.
 * Un tiempo fijo podria soltar antes de que llegue, y el test pasaria sin
 * probar la carrera. `pg_locks` lo ve cualquier rol.
 */
async function aEsperarElLock() {
  for (let intento = 0; intento < 100; intento++) {
    const [fila] = await owner<{ esperando: number }[]>`
      SELECT count(*)::int AS esperando FROM pg_locks WHERE NOT granted`;
    if ((fila?.esperando ?? 0) > 0) return;
    await new Promise((resolver) => setTimeout(resolver, 50));
  }
  throw new Error("La operacion concurrente nunca llego a esperar el lock.");
}

describe("flotilla bajo concurrencia", () => {
  it("una baja que espero a una salida ve el viaje que esa salida abrio", async () => {
    const unidad = await unidadDePrueba(motul);
    const { soltar, transaccion } = await salidaEnCurso(unidad);

    const baja = gestionDeVehiculos.darDeBaja(unidad.vehiculoId, admin());
    const resultado = baja.then(
      () => "dado-de-baja",
      (error: unknown) => error,
    );
    await aEsperarElLock();
    soltar();
    await transaccion;

    expect(await resultado).toBeInstanceOf(ViajeAbiertoError);
    const [vehiculo] = await gestionDeVehiculos.listar(admin());
    expect(vehiculo?.bajaEn).toBeNull();
  });

  it("una segunda salida de la misma unidad, a la vez, es viaje abierto", async () => {
    const unidad = await unidadDePrueba(motul);
    const { soltar, transaccion } = await salidaEnCurso(unidad);

    const salida = bitacoraDeViajes
      .salida(
        { ...unidad, motivo: "OBRA_PUBLICA", destino: "Kini", kmSalida: 1000 },
        admin(),
      )
      .then(
        () => "salio",
        (error: unknown) => error,
      );
    await aEsperarElLock();
    soltar();
    await transaccion;

    expect(await salida).toBeInstanceOf(ViajeAbiertoError);
  });
});
