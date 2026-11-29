import { and, inArray, isNull } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  altaDePersona,
  fusionarPersonas,
  PersonaDadaDeBajaError,
  personaPorId,
} from "@/modules/padron";
import { fechaCivilEnMerida } from "@/shared/lib/fecha";
import {
  limpiar,
  motul,
  owner,
  sembrar,
} from "@/shared/tenancy/municipiosDePrueba";
import { cerrarConexion, withTenant } from "@/shared/tenancy/withTenant";
import {
  darDeBajaDomicilio,
  darDeBajaPersonaDelPadron,
  registrarMudanza,
  residentesDeDomicilio,
} from "./composicion";
import { ResidenteDadoDeBajaError } from "./domain";
import { residencias } from "./infrastructure/esquema";
import { contextoDe, crearDomicilio, crearLugar } from "./lugarDePrueba";

/**
 * S1 de `persona-de-baja-coherente`: la baja de una persona cierra su
 * residencia abierta en la misma transaccion, con la fecha de la baja. S3: una
 * segunda baja no reescribe esa fecha.
 */
beforeAll(async () => {
  await sembrar();
});

afterAll(async () => {
  await limpiar();
  await owner.end();
  await cerrarConexion();
});

const vecinaEn = async (nombreCalle: string) => {
  const { id: personaId } = await altaDePersona(
    {
      nombres: nombreCalle,
      primerApellido: "Uc",
      segundoApellido: null,
      curp: null,
    },
    contextoDe(),
  );
  const comisaria = await crearLugar("comisaria", `Comisaria ${nombreCalle}`);
  const colonia = await crearLugar(
    "colonia",
    `Colonia ${nombreCalle}`,
    comisaria,
  );
  const domicilioId = await crearDomicilio(colonia, nombreCalle);
  await registrarMudanza(personaId, domicilioId, contextoDe());
  return { personaId, domicilioId };
};

const residenciasDe = (personaId: string) =>
  withTenant(motul, (tx) =>
    tx
      .select({ hastaEn: residencias.hastaEn })
      .from(residencias)
      .where(inArray(residencias.personaId, [personaId])),
  );

const abiertasDe = (personaId: string) =>
  withTenant(motul, (tx) =>
    tx
      .select({ id: residencias.id })
      .from(residencias)
      .where(
        and(
          inArray(residencias.personaId, [personaId]),
          isNull(residencias.hastaEn),
        ),
      ),
  );

describe("S1: dar de baja a una persona cierra su residencia", () => {
  it("cierra la residencia con la fecha de la baja y conserva el historial", async () => {
    const { personaId } = await vecinaEn("Calle Baja Cierra");

    await darDeBajaPersonaDelPadron(personaId, contextoDe());

    const persona = await personaPorId(personaId, contextoDe());
    const filas = await residenciasDe(personaId);
    expect(filas).toHaveLength(1);
    if (!persona?.bajaEn) throw new Error("La baja no quedo registrada.");
    expect(filas[0]?.hastaEn).toBe(fechaCivilEnMerida(persona.bajaEn));
    await expect(abiertasDe(personaId)).resolves.toEqual([]);
  });

  it("deja de contar como residente y el domicilio se puede dar de baja", async () => {
    const { personaId, domicilioId } = await vecinaEn("Calle Baja Libera");

    await darDeBajaPersonaDelPadron(personaId, contextoDe());

    await expect(
      residentesDeDomicilio(domicilioId, contextoDe()),
    ).resolves.toEqual([]);
    await expect(
      darDeBajaDomicilio(domicilioId, contextoDe()),
    ).resolves.toBeUndefined();
  });
});

describe("S1 con una fusion de por medio", () => {
  it("cierra tambien la residencia que la perdedora conservaba abierta", async () => {
    const perdedora = await vecinaEn("Calle Perdedora De Baja");
    const ganadora = await vecinaEn("Calle Ganadora De Baja");
    await fusionarPersonas(
      perdedora.personaId,
      ganadora.personaId,
      contextoDe(),
    );

    await darDeBajaPersonaDelPadron(perdedora.personaId, contextoDe());

    await expect(abiertasDe(perdedora.personaId)).resolves.toEqual([]);
    await expect(abiertasDe(ganadora.personaId)).resolves.toEqual([]);
  });
});

describe("S3: una segunda baja no reescribe la fecha", () => {
  it("se rechaza y la fecha de la primera queda", async () => {
    const { personaId } = await vecinaEn("Calle Doble Baja");
    await darDeBajaPersonaDelPadron(personaId, contextoDe());
    const primera = (await personaPorId(personaId, contextoDe()))?.bajaEn;

    await expect(
      darDeBajaPersonaDelPadron(personaId, contextoDe()),
    ).rejects.toBeInstanceOf(PersonaDadaDeBajaError);
    expect((await personaPorId(personaId, contextoDe()))?.bajaEn).toEqual(
      primera,
    );
  });
});

describe("S2: no se registra una mudanza de una persona de baja", () => {
  it("se rechaza y no abre residencia", async () => {
    const { personaId } = await vecinaEn("Calle Mudanza De Baja");
    await darDeBajaPersonaDelPadron(personaId, contextoDe());
    const { domicilioId: otraCasa } = await vecinaEn("Calle Otra Casa");

    await expect(
      registrarMudanza(personaId, otraCasa, contextoDe()),
    ).rejects.toBeInstanceOf(ResidenteDadoDeBajaError);
    await expect(abiertasDe(personaId)).resolves.toEqual([]);
  });
});
