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
import {
  bitacoraDeViajes,
  controlDeCombustible,
  gestionDeVehiculos,
} from "./composicion";
import { KmDeCargaMenorError, ViajeAbiertoError } from "./domain";
import { unidadDePrueba } from "./flotillaDePrueba";

let gente: GentePorMunicipio;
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

/**
 * Una escritura que tomo la fila del vehiculo y guardo su fila, sin
 * confirmar todavia: por omision, una salida que abrio su viaje. `soltar`
 * hace el COMMIT: hasta entonces, quien pida la misma fila con FOR UPDATE
 * espera.
 */
type Unidad = Awaited<ReturnType<typeof unidadDePrueba>>;
type TxParalela = Parameters<Parameters<typeof enTransaccionParalela>[1]>[0];
type Guardar = (
  tx: TxParalela,
  datos: Unidad & { registradoPor: string },
) => Promise<unknown>;

const abrirViaje: Guardar = (tx, { vehiculoId, choferId, registradoPor }) =>
  tx`INSERT INTO viajes (ayuntamiento_id, vehiculo_id, chofer_id,
      registrado_por_usuario_id, motivo, destino, km_salida)
    VALUES (${motul}, ${vehiculoId}, ${choferId},
      ${registradoPor}, 'OBRA_PUBLICA', 'Kini', 1000)`;

const cargarA2000: Guardar = (tx, { vehiculoId, registradoPor }) =>
  tx`INSERT INTO cargas_de_combustible (ayuntamiento_id, vehiculo_id, litros,
      km, folio, registrado_por_usuario_id)
    VALUES (${motul}, ${vehiculoId}, 40, 2000, 'T-1', ${registradoPor})`;

async function salidaEnCurso(unidad: Unidad, guardar: Guardar = abrirViaje) {
  let soltar = () => {};
  const liberada = new Promise<void>((resolver) => {
    soltar = resolver;
  });
  let avisar: (xid: string) => void = () => {};
  let fallar: (error: unknown) => void = () => {};
  const tomada = new Promise<string>((resolver, rechazar) => {
    avisar = resolver;
    fallar = rechazar;
  });
  const registradoPor = admin().usuario.id;

  const transaccion = enTransaccionParalela(motul, async (tx) => {
    await tx`SELECT id FROM vehiculos WHERE id = ${unidad.vehiculoId} FOR UPDATE`;
    await guardar(tx, { ...unidad, registradoPor });
    // El xid de 32 bits es el que `pg_locks.transactionid` muestra.
    const [{ xid } = { xid: "" }] = await tx<{ xid: string }[]>`
      SELECT (txid_current() % 4294967296)::text AS xid`;
    avisar(xid);
    await liberada;
  });
  // Si la siembra falla antes de avisar, el test cae con la causa real en
  // vez de colgarse hasta el timeout.
  transaccion.catch(fallar);
  const xid = await tomada;
  return { soltar, transaccion, xid };
}

/**
 * Espera a que la operacion concurrente este de verdad bloqueada en el lock.
 * Un tiempo fijo podria soltar antes de que llegue, y el test pasaria sin
 * probar la carrera. `pg_locks` lo ve cualquier rol; se cuenta solo a quien
 * espera la transaccion de esta salida, no a cualquier proceso de la base.
 */
async function aEsperarElLock(xid: string) {
  for (let intento = 0; intento < 100; intento++) {
    const [fila] = await owner<{ esperando: number }[]>`
      SELECT count(*)::int AS esperando FROM pg_locks
      WHERE NOT granted AND locktype = 'transactionid'
        AND transactionid::text = ${xid}`;
    if ((fila?.esperando ?? 0) > 0) return;
    await new Promise((resolver) => setTimeout(resolver, 50));
  }
  throw new Error("La operacion concurrente nunca llego a esperar el lock.");
}

describe("flotilla bajo concurrencia", () => {
  it("una baja que espero a una salida ve el viaje que esa salida abrio", async () => {
    const unidad = await unidadDePrueba(motul);
    const { soltar, transaccion, xid } = await salidaEnCurso(unidad);

    const baja = gestionDeVehiculos.darDeBaja(unidad.vehiculoId, admin());
    const resultado = baja.then(
      () => "dado-de-baja",
      (error: unknown) => error,
    );
    await aEsperarElLock(xid);
    soltar();
    await transaccion;

    expect(await resultado).toBeInstanceOf(ViajeAbiertoError);
    const [vehiculo] = await gestionDeVehiculos.listar(admin());
    expect(vehiculo?.bajaEn).toBeNull();
  });

  it("una segunda salida de la misma unidad, a la vez, es viaje abierto", async () => {
    const unidad = await unidadDePrueba(motul);
    const { soltar, transaccion, xid } = await salidaEnCurso(unidad);

    const salida = bitacoraDeViajes
      .salida(
        { ...unidad, motivo: "OBRA_PUBLICA", destino: "Kini", kmSalida: 1000 },
        admin(),
      )
      .then(
        () => "salio",
        (error: unknown) => error,
      );
    await aEsperarElLock(xid);
    soltar();
    await transaccion;

    expect(await salida).toBeInstanceOf(ViajeAbiertoError);
  });

  it("una carga que espero a otra ve el km que esa otra guardo", async () => {
    const unidad = await unidadDePrueba(motul);
    const { soltar, transaccion, xid } = await salidaEnCurso(
      unidad,
      cargarA2000,
    );

    const carga = controlDeCombustible
      .registrar(
        { vehiculoId: unidad.vehiculoId, litros: 40, km: 1500, folio: "T-2" },
        admin(),
      )
      .then(
        () => "cargo",
        (error: unknown) => error,
      );
    await aEsperarElLock(xid);
    soltar();
    await transaccion;

    expect(await carga).toBeInstanceOf(KmDeCargaMenorError);
  });
});
