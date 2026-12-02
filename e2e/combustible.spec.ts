import { randomBytes } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { accederAMotul } from "./acceder";
import { urlDe } from "./municipios";

/**
 * S2-S5 de `combustible` contra la aplicacion construida, por el POST
 * nativo: dos cargas con su rendimiento, los dos rechazos de negocio, la
 * ficha con el promedio y la anulacion con su casilla.
 */

test.describe.configure({ mode: "serial" });

const numero = `CMB-${randomBytes(3).toString("hex").toUpperCase()}`;

async function cargar(
  page: Page,
  campos: { litros: string; km: string; folio: string },
) {
  await page.goto(urlDe("motul", "/flotilla/combustible/carga"));
  const unidad = page.getByLabel("Vehículo");
  const valor = await unidad
    .locator("option", { hasText: numero })
    .getAttribute("value");
  await unidad.selectOption(valor ?? "");
  await page.getByLabel("Litros cargados").fill(campos.litros);
  await page.getByLabel("Km del odómetro").fill(campos.km);
  await page.getByLabel("Folio del vale o ticket").fill(campos.folio);
  await page.getByRole("button", { name: "Registrar carga" }).click();
}

test("dos cargas dan el rendimiento y los rechazos vuelven con su mensaje", async ({
  page,
}) => {
  await accederAMotul(page);
  await page.goto(urlDe("motul", "/flotilla/vehiculos/alta"));
  await page.getByLabel("Número económico").fill(numero);
  await page.getByLabel("Placas").fill("YUC-555");
  await page.getByLabel("Marca y modelo").fill("Pipa de agua");
  await page.getByLabel("Tipo").selectOption("CAMION");
  await page.getByLabel("Kilometraje actual").fill("12000");
  await page.getByRole("button", { name: "Registrar vehículo" }).click();
  await page.waitForURL(/ok=vehiculo-registrado/);

  await cargar(page, { litros: "40", km: "12500", folio: "T-1" });
  await page.waitForURL(/ok=carga-registrada/);
  await cargar(page, { litros: "40,5", km: "12905", folio: "T-2" });
  await page.waitForURL(/ok=carga-registrada/);

  const listado = page.getByRole("list", { name: "Cargas de combustible" });
  await expect(listado).toContainText("40.5 L");
  await expect(listado).toContainText("10.0 km/l");
  await expect(listado).toContainText("Primera carga");

  await cargar(page, { litros: "30", km: "12000", folio: "T-3" });
  await page.waitForURL(/error=km-de-carga-menor/);
  await expect(
    page.getByText("El kilometraje de la carga es menor"),
  ).toBeVisible();

  await cargar(page, { litros: "30", km: "13200", folio: "t-2" });
  await page.waitForURL(/error=folio-duplicado/);
  await expect(page.getByText("Ese folio ya está registrado")).toBeVisible();
});

test("la ficha da el promedio y la anulacion pide la casilla", async ({
  page,
}) => {
  await accederAMotul(page);
  await page.goto(urlDe("motul", "/flotilla/vehiculos"));
  await page
    .getByRole("link", { name: new RegExp(`ficha de ${numero}`) })
    .click();

  await expect(
    page.getByText("Rendimiento promedio").locator(".."),
  ).toContainText("10.0 km/l");

  await page.getByLabel("Carga", { exact: true }).selectOption({ index: 1 });
  await page.getByLabel(/Confirmo la anulación/).check();
  await page.getByRole("button", { name: "Anular carga" }).click();

  await page.waitForURL(/ok=carga-anulada/);
  await expect(page.getByText("Carga anulada.")).toBeVisible();
  await expect(
    page.getByText("Rendimiento promedio").locator(".."),
  ).toContainText("Sin datos todavía");
});
