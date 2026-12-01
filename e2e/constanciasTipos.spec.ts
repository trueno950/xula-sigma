import { randomBytes } from "node:crypto";
import { expect, test } from "@playwright/test";
import postgres from "postgres";
import { accederAMotul } from "./acceder";
import { MUNICIPIOS, urlDe } from "./municipios";

/**
 * S2, S5 y S8 de `constancias-tipos` contra la aplicacion construida: cada
 * tipo nuevo se elige con un enlace, pide sus propios datos por el POST
 * nativo y sale con su prefijo de folio y su texto.
 */

type IdRow = { id: string };
type Escenario = { titularId: string; apellido: string; dependiente: string };

const exigir = <T>(fila: T | undefined, concepto: string): T => {
  if (!fila) throw new Error(`Falta fila de ${concepto} en el escenario.`);
  return fila;
};

/** Titular con residencia vigente, una persona dependiente y el bloque de firma. */
async function sembrar(): Promise<Escenario> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Falta DATABASE_URL para el E2E de constancias.");

  const marca = randomBytes(4).toString("hex");
  const apellido = `Tipos${marca}`;
  const dependiente = `Dependiente${marca}`;
  const motul = MUNICIPIOS.motul.id;
  const app = postgres(url, { max: 1 });

  try {
    return await app.begin(async (tx) => {
      await tx`SELECT set_config('app.tenant', ${motul}, true)`;
      await tx`
        INSERT INTO configuracion_de_documentos (ayuntamiento_id, datos)
        VALUES (${motul}, ${tx.json({
          firmanteNombre: "Maria Poot Canul",
          firmanteCargo: "Secretaria Municipal",
        })})
        ON CONFLICT (ayuntamiento_id) DO UPDATE SET datos = excluded.datos
      `;
      const [lugar] = await tx<IdRow[]>`
        INSERT INTO lugares (ayuntamiento_id, tipo, nombre)
        VALUES (${motul}, 'comisaria', ${`Comisaria Emisiones ${marca}`})
        RETURNING id
      `;
      const lugarId = exigir(lugar, "asentamiento").id;
      const [calle] = await tx<IdRow[]>`
        INSERT INTO calles (ayuntamiento_id, nombre, lugar_id)
        VALUES (${motul}, ${`Calle Emisiones ${marca}`}, ${lugarId})
        RETURNING id
      `;
      const [domicilio] = await tx<IdRow[]>`
        INSERT INTO domicilios (ayuntamiento_id, lugar_id, calle_id, numero)
        VALUES (${motul}, ${lugarId}, ${exigir(calle, "calle").id}, '12')
        RETURNING id
      `;
      const [titular, otra] = await tx<IdRow[]>`
        INSERT INTO personas (ayuntamiento_id, nombres, primer_apellido, nombre_normalizado)
        VALUES (${motul}, 'Rosa', ${apellido}, ${`rosa ${apellido}`.toLowerCase()}),
               (${motul}, 'Luis', ${dependiente}, ${`luis ${dependiente}`.toLowerCase()})
        RETURNING id
      `;
      const titularId = exigir(titular, "titular").id;
      exigir(otra, "dependiente");
      await tx`
        INSERT INTO residencias (ayuntamiento_id, persona_id, domicilio_id, desde_en)
        VALUES (${motul}, ${titularId}, ${exigir(domicilio, "domicilio").id}, CURRENT_DATE - 400)
      `;
      return { titularId, apellido, dependiente };
    });
  } finally {
    await app.end();
  }
}

let escenario: Escenario;

test.beforeAll(async () => {
  escenario = await sembrar();
});

const emision = (query = "") =>
  urlDe(
    "motul",
    `/constancias/emitir?personaId=${escenario.titularId}${query}`,
  );

test("origen: se elige con un enlace, pide nacimiento y sale con folio ORI", async ({
  page,
}) => {
  await accederAMotul(page);
  await page.goto(emision());

  await page.getByRole("link", { name: /^Origen/ }).click();
  await expect(page.getByRole("link", { name: /^Origen/ })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(page.getByRole("article")).toContainText(
    "[localidad de nacimiento]",
  );

  await page.getByLabel("Localidad de nacimiento").fill("Kantirix");
  await page.getByLabel("Fecha de nacimiento").fill("1990-07-04");
  await page.getByRole("button", { name: "Emitir constancia" }).click();

  await page.waitForURL(/\/constancias\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    /^ORI-\d{4}-\d{6}$/,
  );
  await expect(page.getByRole("article")).toContainText(
    "es originario(a) de Kantirix",
  );
  await expect(page.getByRole("article")).toContainText("4 de julio de 1990");

  const pdf = await page.request.get(`${page.url()}/pdf`);
  expect(pdf.status()).toBe(200);
  expect(pdf.headers()["content-type"]).toContain("application/pdf");
});

test("bajos recursos sin fin vuelve con el error y conserva el tipo", async ({
  page,
}) => {
  await accederAMotul(page);
  await page.goto(emision("&tipo=BAJOS_RECURSOS"));

  await page.getByRole("button", { name: "Emitir constancia" }).click();

  // La URL ya traia el tipo: esperar al `error=` es esperar al redirect.
  await page.waitForURL(/error=/);
  expect(page.url()).toContain("tipo=BAJOS_RECURSOS");
  await expect(
    page.getByText("Elija para qué se pide la constancia."),
  ).toBeVisible();
});

test("dependencia: busca al dependiente en el padron y nombra el parentesco", async ({
  page,
}) => {
  await accederAMotul(page);
  await page.goto(emision("&tipo=DEPENDENCIA_ECONOMICA"));

  await expect(
    page.getByRole("button", { name: "Emitir constancia" }),
  ).toHaveCount(0);

  await page
    .getByLabel("Buscar a la persona que depende del titular")
    .fill(escenario.dependiente);
  await page.getByRole("button", { name: "Buscar" }).click();
  await page
    .getByRole("link", { name: new RegExp(escenario.dependiente) })
    .click();

  await page.getByLabel("Parentesco con el titular").selectOption("HIJO");
  await page.getByRole("button", { name: "Emitir constancia" }).click();

  await page.waitForURL(/\/constancias\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    /^DEP-\d{4}-\d{6}$/,
  );
  await expect(page.getByRole("article")).toContainText(
    `Luis ${escenario.dependiente}, hijo(a) de C. Rosa ${escenario.apellido}`,
  );
});
