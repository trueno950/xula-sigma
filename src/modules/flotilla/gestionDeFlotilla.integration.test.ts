import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  contextoDe,
  type GentePorMunicipio,
  sembrarGente,
} from "@/shared/auth/genteDePrueba";
import { NoEncontradoError } from "@/shared/lib/errores";
import { bitacora } from "@/shared/tenancy/esquema";
import {
  limpiar,
  motul,
  owner,
  sembrar,
} from "@/shared/tenancy/municipiosDePrueba";
import { cerrarConexion, withTenant } from "@/shared/tenancy/withTenant";
import { gestionDeChoferes, gestionDeVehiculos } from "./composicion";
import { NumeroEconomicoDuplicadoError, ViajeAbiertoError } from "./domain";
import { unidadDePrueba } from "./flotillaDePrueba";
import { viajes } from "./infrastructure/esquema";

let gente: GentePorMunicipio;
const admin = () => contextoDe(gente, "motul", "ADMIN_MUNICIPAL");
const datos = (numeroEconomico: string) => ({
  numeroEconomico,
  placas: "YUC-777",
  descripcion: "Pipa de agua",
  tipo: "CAMION" as const,
  odometroInicial: 5000,
});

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

describe("gestion de vehiculos contra Postgres", () => {
  it("un numero economico repetido entre activos se rechaza con su error", async () => {
    await gestionDeVehiculos.alta(datos("P-1"), admin());

    await expect(
      gestionDeVehiculos.alta(datos("p-1"), admin()),
    ).rejects.toThrow(NumeroEconomicoDuplicadoError);
  });

  it("el numero de una unidad dada de baja se puede volver a usar", async () => {
    const id = await gestionDeVehiculos.alta(datos("P-2"), admin());
    await gestionDeVehiculos.darDeBaja(id, admin());

    await expect(
      gestionDeVehiculos.alta(datos("P-2"), admin()),
    ).resolves.toBeTruthy();
  });

  it("el listado dice el ultimo km y si la unidad esta en viaje", async () => {
    const { vehiculoId, choferId } = await unidadDePrueba(motul);
    await withTenant(motul, (tx) =>
      tx.insert(viajes).values([
        {
          ayuntamientoId: motul,
          vehiculoId,
          choferId,
          motivo: "OBRA_PUBLICA",
          destino: "Izamal",
          kmSalida: 1000,
          kmLlegada: 1080,
          // Las dos horas del mismo reloj: `sale_en` por defecto es el
          // now() de Postgres y podria quedar despues de un Date de la app.
          saleEn: new Date(Date.now() - 3_600_000),
          regresaEn: new Date(Date.now() - 1_800_000),
          registradoPorUsuarioId: gente.motul.OPERADOR,
        },
      ]),
    );

    const [vehiculo] = await gestionDeVehiculos.listar(admin());

    expect(vehiculo?.ultimoKm).toBe(1080);
    expect(vehiculo?.enViaje).toBe(false);
  });

  it("sin viajes el ultimo km es el inicial, una llegada menor no lo baja y uno abierto marca en viaje", async () => {
    const sinViajes = await unidadDePrueba(motul, "A-1");
    const conLlegadaMenor = await unidadDePrueba(motul, "A-2");
    const enCamino = await unidadDePrueba(motul, "A-3");
    const viaje = (unidad: typeof sinViajes, kmLlegada?: number) => ({
      ayuntamientoId: motul,
      ...unidad,
      motivo: "OBRA_PUBLICA" as const,
      destino: "Izamal",
      kmSalida: 800,
      ...(kmLlegada === undefined
        ? {}
        : {
            kmLlegada,
            saleEn: new Date(Date.now() - 3_600_000),
            regresaEn: new Date(Date.now() - 1_800_000),
          }),
      registradoPorUsuarioId: gente.motul.OPERADOR,
    });
    await withTenant(motul, (tx) =>
      tx.insert(viajes).values([viaje(conLlegadaMenor, 900), viaje(enCamino)]),
    );

    const listado = await gestionDeVehiculos.listar(admin());
    const de = (id: string) => listado.find((v) => v.id === id);

    expect(de(sinViajes.vehiculoId)).toMatchObject({
      ultimoKm: 1000,
      enViaje: false,
    });
    expect(de(conLlegadaMenor.vehiculoId)).toMatchObject({
      ultimoKm: 1000,
      enViaje: false,
    });
    expect(de(enCamino.vehiculoId)?.enViaje).toBe(true);
  });

  it("el administrador de otro municipio no da de baja una unidad ni un chofer ajenos", async () => {
    const { vehiculoId, choferId } = await unidadDePrueba(motul);
    const adminDeTicul = contextoDe(gente, "ticul", "ADMIN_MUNICIPAL");

    await expect(
      gestionDeVehiculos.darDeBaja(vehiculoId, adminDeTicul),
    ).rejects.toThrow(NoEncontradoError);
    await expect(
      gestionDeChoferes.darDeBaja(choferId, adminDeTicul),
    ).rejects.toThrow(NoEncontradoError);
    const [vehiculo] = await gestionDeVehiculos.listar(admin());
    const [chofer] = await gestionDeChoferes.listar(admin());
    expect(vehiculo?.bajaEn).toBeNull();
    expect(chofer?.bajaEn).toBeNull();
  });

  it("una unidad con viaje abierto no se da de baja", async () => {
    const { vehiculoId, choferId } = await unidadDePrueba(motul);
    await withTenant(motul, (tx) =>
      tx.insert(viajes).values({
        ayuntamientoId: motul,
        vehiculoId,
        choferId,
        motivo: "COMISION_OFICIAL",
        destino: "Merida",
        kmSalida: 1000,
        registradoPorUsuarioId: gente.motul.OPERADOR,
      }),
    );

    await expect(
      gestionDeVehiculos.darDeBaja(vehiculoId, admin()),
    ).rejects.toThrow(ViajeAbiertoError);
  });

  it("dar de baja dos veces responde no encontrado y deja una sola traza", async () => {
    const id = await gestionDeVehiculos.alta(datos("P-3"), admin());
    await gestionDeVehiculos.darDeBaja(id, admin());

    await expect(gestionDeVehiculos.darDeBaja(id, admin())).rejects.toThrow(
      NoEncontradoError,
    );
    const trazas = await withTenant(motul, (tx) =>
      tx
        .select({ accion: bitacora.accion })
        .from(bitacora)
        .where(eq(bitacora.entidadId, id))
        .orderBy(bitacora.accion),
    );
    expect(trazas.map((t) => t.accion)).toEqual([
      "ALTA_DE_VEHICULO",
      "BAJA_DE_VEHICULO",
    ]);
  });
});

describe("gestion de choferes contra Postgres", () => {
  it("el alta guarda la licencia como fecha civil y la baja lo saca de los activos", async () => {
    const id = await gestionDeChoferes.alta(
      { nombre: "Maria Pech", licenciaVence: "2027-03-31" },
      admin(),
    );
    await gestionDeChoferes.darDeBaja(id, admin());

    const [chofer] = await gestionDeChoferes.listar(admin());

    expect(chofer?.licenciaVence).toBe("2027-03-31");
    expect(chofer?.bajaEn).toBeInstanceOf(Date);
  });
});
