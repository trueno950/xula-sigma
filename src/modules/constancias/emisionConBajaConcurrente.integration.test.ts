import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  contextoDe,
  type GentePorMunicipio,
  sembrarGente,
} from "@/shared/auth/genteDePrueba";
import {
  enTransaccionParalela,
  limpiar,
  motul,
  owner,
  sembrar,
} from "@/shared/tenancy/municipiosDePrueba";
import { cerrarConexion } from "@/shared/tenancy/withTenant";
import { crearEmitirConstancia } from "./application/emitirConstancia";
import {
  configurarFirmaDePrueba,
  titularConResidenciaVigente,
} from "./constanciaDePrueba";
import { TitularDadoDeBajaError } from "./domain";
import { contadorDeFoliosSql } from "./infrastructure/contadorDeFoliosSql";
import { crearLectorDeDireccionesPorTerritorio } from "./infrastructure/lectorDeDireccionesPorTerritorio";
import { crearLectorDeTitularesPorPadron } from "./infrastructure/lectorDeTitularesPorPadron";
import { repositorioDeConstanciasSql } from "./infrastructure/repositorioDeConstanciasSql";
import { repositorioDeDocumentosSql } from "./infrastructure/repositorioDeDocumentosSql";

/**
 * S6 de `persona-de-baja-coherente`: una baja que confirma mientras se emite.
 * La emision lee al titular antes de abrir su transaccion; sin volver a
 * mirarlo adentro, con su fila bloqueada, sale una constancia a nombre de una
 * persona que ya esta de baja.
 *
 * La baja corre en `enTransaccionParalela` -el pool de integracion tiene una
 * sola conexion-: bloquea la fila como `bloquearPorId`, marca la baja y
 * confirma recien cuando la emision ya quedo esperando.
 */
let gente: GentePorMunicipio;
const actor = (rol: Parameters<typeof contextoDe>[2]) =>
  contextoDe(gente, "motul", rol);

const emitirConstancia = crearEmitirConstancia(
  repositorioDeConstanciasSql,
  contadorDeFoliosSql,
  repositorioDeDocumentosSql,
  crearLectorDeTitularesPorPadron,
  crearLectorDeDireccionesPorTerritorio,
);

beforeAll(async () => {
  await sembrar();
  gente = await sembrarGente();
});

beforeEach(async () => {
  await owner`TRUNCATE folios_de_documentos, constancias, reimpresiones`;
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

const sigueEsperando = async (operacion: Promise<unknown>) => {
  const pendiente = Symbol("pendiente");
  const resultado = await Promise.race([
    operacion.then(
      () => "resuelta",
      () => "rechazada",
    ),
    new Promise((resolver) => setTimeout(() => resolver(pendiente), 300)),
  ]);
  return resultado === pendiente;
};

describe("S6: emitir mientras se da de baja al titular", () => {
  it("la emision espera a la baja, la ve y se rechaza sin constancia", async () => {
    const admin = actor("ADMIN_MUNICIPAL");
    const { personaId } = await titularConResidenciaVigente("Carrera", admin);
    await configurarFirmaDePrueba(admin);

    const bajaMarcada = senial();
    const soltarBaja = senial();
    const baja = enTransaccionParalela(motul, async (tx) => {
      await tx`SELECT id FROM personas WHERE id = ${personaId} FOR NO KEY UPDATE`;
      await tx`UPDATE personas SET baja_en = now() WHERE id = ${personaId}`;
      bajaMarcada.dar();
      await soltarBaja.recibida;
    });
    await bajaMarcada.recibida;

    const emision = emitirConstancia(personaId, actor("OPERADOR"));
    emision.catch(() => {});
    expect(await sigueEsperando(emision)).toBe(true);
    soltarBaja.dar();
    await baja;

    await expect(emision).rejects.toBeInstanceOf(TitularDadoDeBajaError);
    const [fila] = await owner<{ n: number }[]>`
      SELECT count(*)::int AS n FROM constancias WHERE persona_id = ${personaId}`;
    expect(fila?.n).toBe(0);
  });
});
