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
import {
  limpiar,
  motul,
  owner,
  sembrar,
} from "@/shared/tenancy/municipiosDePrueba";
import { cerrarConexion, withTenant } from "@/shared/tenancy/withTenant";
import { comoFotoId, KmDeSalidaMenorError } from "./domain";
import { unidadDePrueba } from "./flotillaDePrueba";
import { fotosDeFlotilla as tablaDeFotos } from "./infrastructure/esquema";

// La composicion elige el almacen al cargarse: el de memoria, sin R2.
vi.stubEnv("XULA_ALMACEN_EN_MEMORIA", "1");
const {
  bitacoraDeViajes,
  consultasDeViajes,
  controlDeCombustible,
  fotosDeFlotilla,
} = await import("./composicion");

const JPEG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 7, 7, 7]);
const PNG = Uint8Array.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1,
]);
let gente: GentePorMunicipio;
const operador = () => contextoDe(gente, "motul", "OPERADOR");
const deTicul = () => contextoDe(gente, "ticul", "CONSULTA");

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
  vi.unstubAllEnvs();
});

const fotosGuardadas = () =>
  withTenant(motul, (tx) => tx.select().from(tablaDeFotos));

describe("fotos de la captura del palacio", () => {
  it("la salida guarda su foto y el municipio la puede ver; otro no", async () => {
    const unidad = await unidadDePrueba(motul);
    await bitacoraDeViajes.salida(
      {
        ...unidad,
        motivo: "OBRA_PUBLICA",
        destino: "Kini",
        kmSalida: 1000,
        fotoDelOdometro: JPEG,
      },
      operador(),
    );

    const [foto] = await fotosGuardadas();
    if (!foto) throw new Error("No se guardo la foto.");
    expect(foto).toMatchObject({ momento: "SALIDA", tipo: "image/jpeg" });
    expect(foto.clave).toMatch(
      new RegExp(`^${motul}/flotilla/[0-9a-f-]{36}\\.jpg$`),
    );
    await expect(
      fotosDeFlotilla.leer(comoFotoId(foto.id), operador()),
    ).resolves.toEqual({
      bytes: JPEG,
      tipo: "image/jpeg",
    });
    await expect(
      fotosDeFlotilla.leer(comoFotoId(foto.id), deTicul()),
    ).resolves.toBeNull();
  });

  it("una salida rechazada no deja foto", async () => {
    const unidad = await unidadDePrueba(motul);

    await expect(
      bitacoraDeViajes.salida(
        {
          ...unidad,
          motivo: "OBRA_PUBLICA",
          destino: "Kini",
          kmSalida: 5,
          fotoDelOdometro: JPEG,
        },
        operador(),
      ),
    ).rejects.toBeInstanceOf(KmDeSalidaMenorError);
    expect(await fotosGuardadas()).toEqual([]);
  });

  it("la carga guarda el odometro y el ticket", async () => {
    const { vehiculoId } = await unidadDePrueba(motul);
    await controlDeCombustible.registrar(
      {
        vehiculoId,
        litros: 40,
        km: 1300,
        folio: "T-1",
        fotoDelOdometro: JPEG,
        fotoDelTicket: PNG,
      },
      operador(),
    );

    const momentos = (await fotosGuardadas()).map((foto) => [
      foto.momento,
      foto.tipo,
    ]);
    expect(momentos.sort()).toEqual([
      ["ODOMETRO_DE_CARGA", "image/jpeg"],
      ["TICKET_DE_CARGA", "image/png"],
    ]);
  });
});

describe("los listados enlazan las fotos", () => {
  it("el historial y las cargas traen sus fotos con el momento", async () => {
    const unidad = await unidadDePrueba(motul);
    await bitacoraDeViajes.salida(
      {
        ...unidad,
        motivo: "OBRA_PUBLICA",
        destino: "Kini",
        kmSalida: 1000,
        fotoDelOdometro: JPEG,
      },
      operador(),
    );
    await controlDeCombustible.registrar(
      {
        vehiculoId: unidad.vehiculoId,
        litros: 40,
        km: 1300,
        folio: "T-1",
        fotoDelTicket: PNG,
      },
      operador(),
    );

    const [viaje] = await consultasDeViajes.listar({}, operador());
    const [carga] = await controlDeCombustible.listar({}, operador());
    expect(viaje?.fotos.map((foto) => foto.momento)).toEqual(["SALIDA"]);
    expect(carga?.fotos.map((foto) => foto.momento)).toEqual([
      "TICKET_DE_CARGA",
    ]);
  });
});
