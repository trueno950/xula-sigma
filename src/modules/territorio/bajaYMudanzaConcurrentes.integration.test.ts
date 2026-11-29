import { and, eq, isNull } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { altaDePersona } from "@/modules/padron";
import {
  enTransaccionParalela,
  limpiar,
  motul,
  owner,
  sembrar,
} from "@/shared/tenancy/municipiosDePrueba";
import { cerrarConexion, withTenant } from "@/shared/tenancy/withTenant";
import { esperarOperacionBloqueada } from "./carrerasDeCalleDePrueba";
import { registrarMudanza } from "./composicion";
import { ResidenteDadoDeBajaError } from "./domain";
import { residencias } from "./infrastructure/esquema";
import { contextoDe, crearDomicilio, crearLugar } from "./lugarDePrueba";

/**
 * S6 de `persona-de-baja-coherente`: una mudanza que llega mientras se da de
 * baja a la persona. Sin el lock de la persona, la mudanza leeria la fila
 * vieja, abriria una residencia nueva y la baja ya habria cerrado las que
 * veia: una persona de baja con domicilio vigente.
 *
 * La baja corre en `enTransaccionParalela` -el pool de integracion tiene una
 * sola conexion- y hace lo que `darDeBajaPersonaDelPadron` escribe, en SQL.
 */
beforeAll(async () => {
  await sembrar();
});

afterAll(async () => {
  await limpiar();
  await owner.end();
  await cerrarConexion();
});

const domicilioEn = async (nombreCalle: string) => {
  const comisaria = await crearLugar("comisaria", `Comisaria ${nombreCalle}`);
  const colonia = await crearLugar(
    "colonia",
    `Colonia ${nombreCalle}`,
    comisaria,
  );
  return crearDomicilio(colonia, nombreCalle);
};

const iniciarBaja = (personaId: string) => {
  let lista: () => void = () => {};
  let liberar: () => void = () => {};
  const marcada = new Promise<void>((resolver) => {
    lista = resolver;
  });
  const soltada = new Promise<void>((resolver) => {
    liberar = resolver;
  });
  const transaccion = enTransaccionParalela(motul, async (tx) => {
    await tx`SELECT id FROM personas WHERE id = ${personaId} FOR NO KEY UPDATE`;
    await tx`UPDATE personas SET baja_en = now() WHERE id = ${personaId}`;
    await tx`UPDATE residencias SET hasta_en = current_date
      WHERE persona_id = ${personaId} AND hasta_en IS NULL`;
    lista();
    await soltada;
  });
  return { marcada, transaccion, liberar };
};

describe("S6: mudanza mientras se da de baja a la persona", () => {
  it("la mudanza espera a la baja, la ve y no abre residencia", async () => {
    const { id: personaId } = await altaDePersona(
      {
        nombres: "Carrera",
        primerApellido: "Baja",
        segundoApellido: null,
        curp: null,
      },
      contextoDe(),
    );
    await registrarMudanza(
      personaId,
      await domicilioEn("Calle Previa Carrera"),
      contextoDe(),
    );
    const nueva = await domicilioEn("Calle Nueva Carrera");

    const baja = iniciarBaja(personaId);
    await baja.marcada;
    const mudanza = registrarMudanza(personaId, nueva, contextoDe());
    await esperarOperacionBloqueada(mudanza);
    baja.liberar();
    await baja.transaccion;

    await expect(mudanza).rejects.toBeInstanceOf(ResidenteDadoDeBajaError);
    const abiertas = await withTenant(motul, (tx) =>
      tx
        .select({ id: residencias.id })
        .from(residencias)
        .where(
          and(
            eq(residencias.personaId, personaId),
            isNull(residencias.hastaEn),
          ),
        ),
    );
    expect(abiertas).toEqual([]);
  });
});
