import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { verificarClave } from "@/shared/auth/contrasenia";
import {
  contextoDe,
  type GentePorMunicipio,
  sembrarGente,
} from "@/shared/auth/genteDePrueba";
import { NoAutorizadoError, NoEncontradoError } from "@/shared/lib/errores";
import { bitacora } from "@/shared/tenancy/esquema";
import {
  limpiar,
  motul,
  owner,
  sembrar,
} from "@/shared/tenancy/municipiosDePrueba";
import { cerrarConexion, withTenant } from "@/shared/tenancy/withTenant";
import { gestionDeChoferes } from "./composicion";
import { PinInvalidoError } from "./domain";
import { unidadDePrueba } from "./flotillaDePrueba";
import { choferes } from "./infrastructure/esquema";

let gente: GentePorMunicipio;
const admin = (municipio: "motul" | "ticul" = "motul") =>
  contextoDe(gente, municipio, "ADMIN_MUNICIPAL");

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

const digestDe = async (choferId: string) => {
  const [fila] = await withTenant(motul, (tx) =>
    tx
      .select({ pinHash: choferes.pinHash })
      .from(choferes)
      .where(eq(choferes.id, choferId as never)),
  );
  return fila?.pinHash ?? null;
};

describe("PIN del chofer contra Postgres", () => {
  it("guarda el hash, el listado solo dice que tiene PIN, y deja traza", async () => {
    const { choferId } = await unidadDePrueba(motul);

    await gestionDeChoferes.asignarPin(choferId, "4815", admin());

    const digest = await digestDe(choferId);
    expect(digest).not.toBe("4815");
    expect(await verificarClave(digest ?? "", "4815")).toBe(true);
    const [chofer] = await gestionDeChoferes.listar(admin());
    expect(chofer?.tienePin).toBe(true);
    expect(JSON.stringify(chofer)).not.toContain("argon2");
    const trazas = await withTenant(motul, (tx) =>
      tx
        .select({ accion: bitacora.accion })
        .from(bitacora)
        .where(eq(bitacora.entidadId, choferId)),
    );
    expect(trazas.map((t) => t.accion)).toEqual(["ASIGNACION_DE_PIN"]);
  });

  it("un PIN nuevo reemplaza al anterior", async () => {
    const { choferId } = await unidadDePrueba(motul);
    await gestionDeChoferes.asignarPin(choferId, "4815", admin());

    await gestionDeChoferes.asignarPin(choferId, "2604", admin());

    const digest = (await digestDe(choferId)) ?? "";
    expect(await verificarClave(digest, "2604")).toBe(true);
    expect(await verificarClave(digest, "4815")).toBe(false);
  });

  it("solo el administrador asigna PIN, y un PIN facil no se guarda", async () => {
    const { choferId } = await unidadDePrueba(motul);

    await expect(
      gestionDeChoferes.asignarPin(
        choferId,
        "4815",
        contextoDe(gente, "motul", "OPERADOR"),
      ),
    ).rejects.toThrow(NoAutorizadoError);
    await expect(
      gestionDeChoferes.asignarPin(choferId, "1234", admin()),
    ).rejects.toThrow(PinInvalidoError);
    expect(await digestDe(choferId)).toBeNull();
  });

  it("un chofer de otro municipio o de baja responde no encontrado", async () => {
    const { choferId } = await unidadDePrueba(motul);

    await expect(
      gestionDeChoferes.asignarPin(choferId, "4815", admin("ticul")),
    ).rejects.toThrow(NoEncontradoError);
    await gestionDeChoferes.darDeBaja(choferId, admin());
    await expect(
      gestionDeChoferes.asignarPin(choferId, "4815", admin()),
    ).rejects.toThrow(NoEncontradoError);
    expect(await digestDe(choferId)).toBeNull();
  });
});
