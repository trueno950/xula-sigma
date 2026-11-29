import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ContextoActual } from "@/shared/auth/contexto";
import {
  limpiar,
  motul,
  owner,
  sembrar,
} from "@/shared/tenancy/municipiosDePrueba";
import { cerrarConexion } from "@/shared/tenancy/withTenant";
import {
  crearAltaDePersona,
  crearDarDeBajaPersona,
  crearFusionarPersonas,
  crearPersonaPorId,
} from "./application";
import {
  CurpsDistintasError,
  PersonaDadaDeBajaError,
  type PersonaId,
} from "./domain";
import {
  catalogoDeAbreviaturasSql,
  repositorioDePersonasSql,
} from "./infrastructure";

/**
 * S4 y S5 de `persona-de-baja-coherente`: la fusion hace lo que promete con la
 * CURP y no toca a una persona dada de baja.
 */
const contexto: ContextoActual = {
  ayuntamientoId: motul,
  usuario: {
    id: "550e8400-e29b-41d4-a716-446655440000",
    rol: "ADMIN_MUNICIPAL",
  },
  origen: "web",
};

const altaDePersona = crearAltaDePersona(
  repositorioDePersonasSql,
  catalogoDeAbreviaturasSql,
);
const fusionarPersonas = crearFusionarPersonas(repositorioDePersonasSql);
const darDeBajaPersona = crearDarDeBajaPersona(repositorioDePersonasSql);
const personaPorId = crearPersonaPorId(repositorioDePersonasSql);

const persona = async (nombres: string, curp: string | null) =>
  (
    await altaDePersona(
      { nombres, primerApellido: "Chi", segundoApellido: null, curp },
      contexto,
    )
  ).id;

const terminalDe = async (id: PersonaId) =>
  (await personaPorId(id, contexto))?.id;

beforeAll(async () => {
  await sembrar();
});

afterAll(async () => {
  await limpiar();
  await owner.end();
  await cerrarConexion();
});

describe("S4: la CURP en la fusion", () => {
  it("si la que se conserva no tiene CURP, recibe la de la elegida", async () => {
    const perdedora = await persona("Con Curp", "CHXC850101MYNNTN08");
    const ganadora = await persona("Sin Curp", null);

    await fusionarPersonas(perdedora, ganadora, contexto);

    expect((await personaPorId(ganadora, contexto))?.curp).toBe(
      "CHXC850101MYNNTN08",
    );
  });

  it("con dos CURP distintas se rechaza y no fusiona", async () => {
    const perdedora = await persona("Curp Uno", "CHXU850101MYNNTN08");
    const ganadora = await persona("Curp Dos", "CHXD850101MYNNTN08");

    await expect(
      fusionarPersonas(perdedora, ganadora, contexto),
    ).rejects.toBeInstanceOf(CurpsDistintasError);
    await expect(terminalDe(perdedora)).resolves.toBe(perdedora);
  });
});

describe("S5: no se fusiona con una persona de baja", () => {
  it.each([
    ["la elegida", "perdedora"],
    ["la que se conserva", "ganadora"],
  ])("si %s esta de baja, se rechaza y no fusiona", async (_caso, deBaja) => {
    const perdedora = await persona(`Baja ${deBaja} p`, null);
    const ganadora = await persona(`Baja ${deBaja} g`, null);
    await darDeBajaPersona(
      deBaja === "perdedora" ? perdedora : ganadora,
      contexto,
    );

    await expect(
      fusionarPersonas(perdedora, ganadora, contexto),
    ).rejects.toBeInstanceOf(PersonaDadaDeBajaError);
    await expect(terminalDe(perdedora)).resolves.toBe(perdedora);
  });
});
