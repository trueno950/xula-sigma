import { randomBytes } from "node:crypto";
import { expect, test } from "@playwright/test";
import { accederAMotul } from "./acceder";
import { urlDe } from "./municipios";

/**
 * S4 de `captura-de-chofer`: el administrador asigna el PIN desde la
 * correccion del chofer y saca la hoja del QR desde la ficha de la unidad.
 */

const marca = randomBytes(3).toString("hex").toUpperCase();
const numero = `QR-${marca}`;
const chofer = `Chofer PIN ${marca}`;

test("el PIN facil se rechaza, el bueno se asigna y la unidad da su QR", async ({
  page,
}) => {
  await accederAMotul(page);
  await page.goto(urlDe("motul", "/flotilla/choferes/alta"));
  await page.getByLabel("Nombre completo").fill(chofer);
  await page.getByRole("button", { name: "Registrar chofer" }).click();
  await page.waitForURL(/ok=chofer-registrado/);
  const fila = page.getByRole("link", {
    name: `Corregir los datos de ${chofer}`,
  });
  await expect(fila).toContainText("Sin PIN");

  await fila.click();
  await page.getByLabel("PIN de 4 números").fill("1234");
  await page.getByRole("button", { name: "Asignar PIN" }).click();
  await page.waitForURL(/error=pin-facil/);
  await expect(
    page.getByText("Ese PIN es muy fácil de adivinar"),
  ).toBeVisible();

  await page.getByLabel("PIN de 4 números").fill("4815");
  await page.getByRole("button", { name: "Asignar PIN" }).click();
  await page.waitForURL(/ok=pin-asignado/);
  expect(page.url()).not.toContain("4815");
  await expect(
    page.getByRole("link", { name: `Corregir los datos de ${chofer}` }),
  ).toContainText("Con PIN");

  await page.goto(urlDe("motul", "/flotilla/vehiculos/alta"));
  await page.getByLabel("Número económico").fill(numero);
  await page.getByLabel("Placas").fill("YUC-321");
  await page.getByLabel("Marca y modelo").fill("Nissan NP300");
  await page.getByLabel("Tipo").selectOption("CAMIONETA");
  await page.getByLabel("Kilometraje actual").fill("100");
  await page.getByRole("button", { name: "Registrar vehículo" }).click();
  await page.waitForURL(/ok=vehiculo-registrado/);
  await page
    .getByRole("link", { name: new RegExp(`ficha de ${numero}`) })
    .click();
  await page.getByRole("link", { name: "QR para el chofer" }).click();

  await expect(
    page.getByRole("img", { name: `Código QR de la unidad ${numero}` }),
  ).toBeVisible();
  await expect(page.getByText(/\/chofer\/[0-9a-f-]{36}$/)).toBeVisible();
});
