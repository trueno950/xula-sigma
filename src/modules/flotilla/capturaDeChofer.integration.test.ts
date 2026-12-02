import { eq } from "drizzle-orm";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  contextoDe,
  type GentePorMunicipio,
  sembrarGente,
} from "@/shared/auth/genteDePrueba";
import { RitmoExcedidoError } from "@/shared/auth/ritmo";
import { bitacora } from "@/shared/tenancy/esquema";
import {
  limpiar,
  motul,
  owner,
  sembrar,
  ticul,
} from "@/shared/tenancy/municipiosDePrueba";
import { cerrarConexion, withTenant } from "@/shared/tenancy/withTenant";
import { KmDeSalidaMenorError, PinIncorrectoError } from "./domain";
import { unidadDePrueba } from "./flotillaDePrueba";
import { viajes } from "./infrastructure/esquema";

vi.stubEnv("XULA_ALMACEN_EN_MEMORIA", "1");
const {
  bitacoraDeViajes,
  capturaDeChofer,
  consultasDeViajes,
  controlDeCombustible,
  gestionDeChoferes,
} = await import("./composicion");

const JPEG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 7, 7, 7]);
let gente: GentePorMunicipio;
const admin = () => contextoDe(gente, "motul", "ADMIN_MUNICIPAL");

beforeAll(async () => {
  await sembrar();
  gente = await sembrarGente();
});

beforeEach(async () => {
  await owner`TRUNCATE fotos_de_flotilla, cargas_de_combustible, viajes, vehiculos, choferes`;
  await owner`TRUNCATE intentos_acceso`;
});

afterAll(async () => {
  await limpiar();
  await owner.end();
  await cerrarConexion();
});

async function unidadConPin() {
  const unidad = await unidadDePrueba(motul);
  await gestionDeChoferes.asignarPin(unidad.choferId, "4815", admin());
  const identidad = {
    ayuntamientoId: motul,
    ...unidad,
    pin: "4815",
    ip: "189.203.10.7",
    origen: "http://motul.xula.localhost",
  };
  return { ...unidad, identidad };
}

const salida = (kmSalida = 1010) => ({
  motivo: "OBRA_PUBLICA" as const,
  destino: "Kini",
  kmSalida,
  fotoDelOdometro: JPEG,
});

describe("captura del chofer contra Postgres", () => {
  it("el regreso del chofer sobre una salida del palacio queda firmado por el", async () => {
    const { identidad, vehiculoId, choferId } = await unidadConPin();
    const operador = contextoDe(gente, "motul", "OPERADOR");
    const viajeId = await bitacoraDeViajes.salida(
      { ...salida(), vehiculoId, choferId },
      operador,
    );

    await capturaDeChofer.regreso(identidad, {
      kmLlegada: 1050,
      fotoDelOdometro: JPEG,
    });

    const [fila] = await withTenant(motul, (tx) =>
      tx
        .select({ regresoPorChoferId: viajes.regresoPorChoferId })
        .from(viajes)
        .where(eq(viajes.id, viajeId)),
    );
    expect(fila?.regresoPorChoferId).toBe(choferId);
    const [viaje] = await consultasDeViajes.listar({}, admin());
    expect(viaje?.capturadoPorChofer).toBe(true);
  });

  it("salida, carga y regreso quedan firmados por el chofer", async () => {
    const { identidad } = await unidadConPin();

    const viajeId = await capturaDeChofer.salida(identidad, salida());
    await capturaDeChofer.carga(identidad, {
      litros: 40,
      km: 1300,
      folio: "T-1",
      fotoDelOdometro: JPEG,
      fotoDelTicket: JPEG,
    });
    await capturaDeChofer.regreso(identidad, {
      kmLlegada: 1350,
      fotoDelOdometro: JPEG,
    });

    const [viaje] = await consultasDeViajes.listar({}, admin());
    expect(viaje?.kmLlegada).toBe(1350);
    expect(viaje?.capturadoPorChofer).toBe(true);
    expect(viaje?.fotos.map((f) => f.momento)).toEqual(["REGRESO", "SALIDA"]);
    const [carga] = await controlDeCombustible.listar({}, admin());
    expect(carga?.capturadoPorChofer).toBe(true);
    const trazas = await withTenant(motul, (tx) =>
      tx
        .select({ accion: bitacora.accion, actor: bitacora.actor })
        .from(bitacora)
        .where(eq(bitacora.entidadId, viajeId)),
    );
    expect(trazas.map((t) => t.accion).sort()).toEqual([
      "REGRESO_DE_VIAJE_POR_CHOFER",
      "SALIDA_DE_VIAJE_POR_CHOFER",
    ]);
    expect(trazas.every((t) => t.actor === null)).toBe(true);
  });

  it("las reglas del odometro son las del palacio", async () => {
    const { identidad } = await unidadConPin();

    await expect(capturaDeChofer.salida(identidad, salida(10))).rejects.toThrow(
      KmDeSalidaMenorError,
    );
  });

  it("tras cinco PIN equivocados, ni el correcto entra", async () => {
    const { identidad } = await unidadConPin();
    const equivocado = { ...identidad, pin: "9999" };

    for (let i = 0; i < 5; i += 1) {
      await expect(
        capturaDeChofer.salida(equivocado, salida()),
      ).rejects.toThrow(PinIncorrectoError);
    }

    await expect(capturaDeChofer.salida(identidad, salida())).rejects.toThrow(
      RitmoExcedidoError,
    );
    expect(await consultasDeViajes.listar({}, admin())).toEqual([]);
  });

  it("un chofer de baja ya no captura", async () => {
    const { choferId, identidad } = await unidadConPin();
    await gestionDeChoferes.darDeBaja(choferId, admin());

    await expect(capturaDeChofer.salida(identidad, salida())).rejects.toThrow(
      PinIncorrectoError,
    );
  });

  it("la pantalla lista solo choferes con PIN y no ve unidades de otro municipio", async () => {
    const { vehiculoId, choferId } = await unidadConPin();
    await unidadDePrueba(motul, "U-02");

    const pantalla = await capturaDeChofer.pantalla(motul, vehiculoId);
    expect(pantalla?.choferes).toEqual([
      { id: choferId, nombreCorto: "Jose C." },
    ]);
    expect(pantalla?.unidad.viajeAbierto).toBeNull();
    expect(await capturaDeChofer.pantalla(ticul, vehiculoId)).toBeNull();
  });

  it("el PIN de un chofer no sirve en otro municipio", async () => {
    const { identidad } = await unidadConPin();
    const deTicul = await unidadDePrueba(ticul, "T-01");

    await expect(
      capturaDeChofer.salida(
        { ...identidad, ayuntamientoId: ticul, vehiculoId: deTicul.vehiculoId },
        salida(),
      ),
    ).rejects.toThrow(PinIncorrectoError);
  });
});
