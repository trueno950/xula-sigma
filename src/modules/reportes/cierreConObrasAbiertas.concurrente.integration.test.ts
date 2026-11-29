import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

/**
 * S4 de `reportes-y-obras-coherentes`: cerrar un reporte mientras se le
 * programa una obra, con los dos casos de uso reales. Sin que programar
 * bloquee la fila del reporte, el cierre cuenta cero obras -la nueva todavia
 * no se inserto-, resuelve y confirma; la obra entra despues, planificada bajo
 * un reporte resuelto.
 *
 * Las dos operaciones necesitan su propia conexion del pool, y el de
 * integracion tiene una (`vitest.config.ts`): este archivo pide dos antes de
 * que `withTenant` arme el suyo. Para detener la programacion justo despues
 * de tomar el reporte, una tercera conexion (`enTransaccionParalela`) sostiene
 * un `LOCK TABLE intervenciones IN SHARE MODE`: deja leer -el conteo del
 * cierre- y frena el INSERT de la obra. `owner`, que tiene una sola conexion,
 * queda libre para mirar `pg_locks`.
 */
vi.hoisted(() => {
  process.env.DB_POOL_MAX = "2";
});

const { enTransaccionParalela, limpiar, motul, owner } = await import(
  "@/shared/tenancy/municipiosDePrueba"
);
const { cerrarConexion } = await import("@/shared/tenancy/withTenant");
const { ReporteConObrasAbiertasError } = await import("./domain");
const {
  cerrar,
  estadoDe,
  moverObra,
  prepararReporteConObras,
  programarOtraObra,
  reporteConObra,
} = await import("./obrasDeReporteDePrueba");

beforeAll(prepararReporteConObras);

beforeEach(async () => {
  await owner`TRUNCATE revisiones_de_intervenciones, intervenciones, reportes, movimientos_de_reportes, folios_de_reportes`;
});

afterAll(async () => {
  await limpiar();
  await owner.end();
  await cerrarConexion();
});

const senial = () => {
  let dar = () => {};
  const recibida = new Promise<void>((resolver) => {
    dar = resolver;
  });
  return { dar, recibida };
};

/** Cuantas transacciones esperan un lock que otra tiene. */
const esperandoUnLock = async () => {
  const [fila] = await owner<{ n: number }[]>`
    SELECT count(*)::int AS n FROM pg_locks WHERE NOT granted`;
  return fila?.n ?? 0;
};

const hasta = async (condicion: () => Promise<boolean>) => {
  while (!(await condicion())) await new Promise((r) => setTimeout(r, 10));
};

describe("S4: cerrar el reporte mientras se le programa una obra", () => {
  it("el cierre espera a la obra nueva, la cuenta y se rechaza", async () => {
    const { reporteId, obraId } = await reporteConObra("Comisaria Cruce");
    await moverObra(obraId, "CANCELADA");

    const tablaTomada = senial();
    const soltarTabla = senial();
    const candado = enTransaccionParalela(motul, async (tx) => {
      await tx`LOCK TABLE intervenciones IN SHARE MODE`;
      tablaTomada.dar();
      await soltarTabla.recibida;
    });
    await tablaTomada.recibida;

    const programacion = programarOtraObra(reporteId);
    await hasta(async () => (await esperandoUnLock()) >= 1);

    let cierreTermino = false;
    const cierre = cerrar(reporteId, "RESUELTO").finally(() => {
      cierreTermino = true;
    });
    cierre.catch(() => {});
    await hasta(async () => cierreTermino || (await esperandoUnLock()) >= 2);

    soltarTabla.dar();
    await candado;
    await programacion;

    await expect(cierre).rejects.toBeInstanceOf(ReporteConObrasAbiertasError);
    await expect(estadoDe(reporteId)).resolves.toBe("EN_ATENCION");
  });
});
