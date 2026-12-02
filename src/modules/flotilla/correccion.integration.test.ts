import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  contextoDe,
  type GentePorMunicipio,
  sembrarGente,
} from "@/shared/auth/genteDePrueba";
import { NoEncontradoError } from "@/shared/lib/errores";
import {
  limpiar,
  motul,
  owner,
  sembrar,
} from "@/shared/tenancy/municipiosDePrueba";
import { cerrarConexion } from "@/shared/tenancy/withTenant";
import { gestionDeChoferes, gestionDeVehiculos } from "./composicion";
import { NumeroEconomicoDuplicadoError } from "./domain";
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

describe("correccion contra Postgres", () => {
  const correccion = (numeroEconomico: string) => ({
    numeroEconomico,
    placas: "YUC-777",
    descripcion: "Ford Ranger 2021",
    tipo: "CAMIONETA" as const,
  });

  it("corrige los datos de la unidad y conserva su odometro inicial", async () => {
    const { vehiculoId } = await unidadDePrueba(motul, "A-1");

    await gestionDeVehiculos.corregir(vehiculoId, correccion("A-9"), admin());
    const [vehiculo] = await gestionDeVehiculos.listar(admin());

    expect(vehiculo).toMatchObject({
      ...correccion("A-9"),
      odometroInicial: 1000,
    });
  });

  it("no corrige al numero de otra unidad activa", async () => {
    await unidadDePrueba(motul, "A-1");
    const { vehiculoId } = await unidadDePrueba(motul, "A-2");

    await expect(
      gestionDeVehiculos.corregir(vehiculoId, correccion("a-1"), admin()),
    ).rejects.toThrow(NumeroEconomicoDuplicadoError);
  });

  it("una unidad de baja o de otro municipio es no encontrada", async () => {
    const deBaja = await unidadDePrueba(motul, "A-1");
    await gestionDeVehiculos.darDeBaja(deBaja.vehiculoId, admin());
    const ajena = await unidadDePrueba(motul, "A-2");
    const adminDeTicul = contextoDe(gente, "ticul", "ADMIN_MUNICIPAL");

    await expect(
      gestionDeVehiculos.corregir(
        deBaja.vehiculoId,
        correccion("A-3"),
        admin(),
      ),
    ).rejects.toThrow(NoEncontradoError);
    await expect(
      gestionDeVehiculos.corregir(
        ajena.vehiculoId,
        correccion("A-3"),
        adminDeTicul,
      ),
    ).rejects.toThrow(NoEncontradoError);
    await expect(
      gestionDeChoferes.corregir(
        ajena.choferId,
        { nombre: "Otro Nombre", licenciaVence: null },
        adminDeTicul,
      ),
    ).rejects.toThrow(NoEncontradoError);
    expect(
      await gestionDeChoferes.porId(ajena.choferId, adminDeTicul),
    ).toBeNull();
  });

  it("corrige al chofer y puede quitarle la fecha de licencia", async () => {
    const { choferId } = await unidadDePrueba(motul);

    await gestionDeChoferes.corregir(
      choferId,
      { nombre: "Jose Can Chi", licenciaVence: "2027-05-01" },
      admin(),
    );
    const corregido = await gestionDeChoferes.porId(choferId, admin());
    await gestionDeChoferes.corregir(
      choferId,
      { nombre: "Jose Can Chi", licenciaVence: null },
      admin(),
    );
    const sinLicencia = await gestionDeChoferes.porId(choferId, admin());

    expect(corregido).toMatchObject({
      nombre: "Jose Can Chi",
      licenciaVence: "2027-05-01",
    });
    expect(sinLicencia?.licenciaVence).toBeNull();
  });
});
