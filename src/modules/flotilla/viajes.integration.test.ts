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
  ticul,
} from "@/shared/tenancy/municipiosDePrueba";
import { cerrarConexion } from "@/shared/tenancy/withTenant";
import {
  bitacoraDeViajes,
  consultasDeViajes,
  gestionDeChoferes,
  gestionDeVehiculos,
} from "./composicion";
import {
  ChoferDeBajaError,
  KmDeSalidaMenorError,
  ViajeAbiertoError,
  ViajeCerradoError,
} from "./domain";
import { unidadDePrueba } from "./flotillaDePrueba";

let gente: GentePorMunicipio;
const operador = () => contextoDe(gente, "motul", "OPERADOR");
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

const salidaDe = (
  unidad: Awaited<ReturnType<typeof unidadDePrueba>>,
  kmSalida: number,
) => ({
  ...unidad,
  motivo: "SERVICIOS_PUBLICOS" as const,
  destino: "Comisaria Kini",
  kmSalida,
});

describe("bitacora de viajes contra Postgres", () => {
  it("salida y regreso mueven el ultimo km de la unidad", async () => {
    const unidad = await unidadDePrueba(motul);

    const viajeId = await bitacoraDeViajes.salida(
      salidaDe(unidad, 1000),
      operador(),
    );
    const [enCamino] = await consultasDeViajes.abiertos(operador());
    await bitacoraDeViajes.regreso({ viajeId, kmLlegada: 1042 }, operador());
    const [vehiculo] = await gestionDeVehiculos.listar(operador());
    const viaje = await consultasDeViajes.porId(viajeId, operador());

    expect(enCamino?.id).toBe(viajeId);
    expect(enCamino?.chofer).toBe("Jose Can Pech");
    expect(vehiculo?.ultimoKm).toBe(1042);
    expect(vehiculo?.enViaje).toBe(false);
    expect(viaje?.regresaEn).toBeInstanceOf(Date);
    expect(await consultasDeViajes.abiertos(operador())).toEqual([]);
  });

  it("la siguiente salida no puede arrancar debajo de la ultima llegada", async () => {
    const unidad = await unidadDePrueba(motul);
    const viajeId = await bitacoraDeViajes.salida(
      salidaDe(unidad, 1000),
      operador(),
    );
    await bitacoraDeViajes.regreso({ viajeId, kmLlegada: 1042 }, operador());

    await expect(
      bitacoraDeViajes.salida(salidaDe(unidad, 1041), operador()),
    ).rejects.toThrow(KmDeSalidaMenorError);
  });

  it("una unidad en camino no vuelve a salir, y un viaje no se cierra dos veces", async () => {
    const unidad = await unidadDePrueba(motul);
    const viajeId = await bitacoraDeViajes.salida(
      salidaDe(unidad, 1000),
      operador(),
    );

    await expect(
      bitacoraDeViajes.salida(salidaDe(unidad, 1000), operador()),
    ).rejects.toThrow(ViajeAbiertoError);
    await bitacoraDeViajes.regreso({ viajeId, kmLlegada: 1010 }, operador());
    await expect(
      bitacoraDeViajes.regreso({ viajeId, kmLlegada: 1020 }, operador()),
    ).rejects.toThrow(ViajeCerradoError);
  });

  it("un chofer de baja no sale de viaje", async () => {
    const unidad = await unidadDePrueba(motul);
    await gestionDeChoferes.darDeBaja(unidad.choferId, admin());

    await expect(
      bitacoraDeViajes.salida(salidaDe(unidad, 1000), operador()),
    ).rejects.toThrow(ChoferDeBajaError);
  });

  it("la unidad y el viaje de otro municipio son no encontrados", async () => {
    const deTicul = await unidadDePrueba(ticul);
    const viajeDeTicul = await bitacoraDeViajes.salida(
      salidaDe(deTicul, 1000),
      contextoDe(gente, "ticul", "OPERADOR"),
    );

    await expect(
      bitacoraDeViajes.salida(salidaDe(deTicul, 1000), operador()),
    ).rejects.toThrow(NoEncontradoError);
    await expect(
      bitacoraDeViajes.regreso(
        { viajeId: viajeDeTicul, kmLlegada: 1100 },
        operador(),
      ),
    ).rejects.toThrow(NoEncontradoError);
    expect(await consultasDeViajes.porId(viajeDeTicul, operador())).toBeNull();
  });
});
