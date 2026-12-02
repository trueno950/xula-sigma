import { randomBytes } from "node:crypto";
import { expect, test } from "@playwright/test";
import { accederAMotul } from "./acceder";
import { urlDe } from "./municipios";

/**
 * S4-S6 de `captura-de-chofer`: el chofer abre la pantalla del QR sin sesion
 * y sin JavaScript, se equivoca de PIN, registra la salida con la foto del
 * tablero y despues el regreso. El palacio la ve marcada.
 */

const marca = randomBytes(3).toString("hex").toUpperCase();
const numero = `CH-${marca}`;
const nombre = `Q${marca} Canché Pech`;
const corto = `Q${marca} C.`;
const TABLERO = {
  name: "tablero.jpg",
  mimeType: "image/jpeg",
  buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46]),
};

test("el chofer captura salida y regreso desde el QR, sin sesion ni JavaScript", async ({
  page,
  browser,
}) => {
  await accederAMotul(page);
  await page.goto(urlDe("motul", "/flotilla/choferes/alta"));
  await page.getByLabel("Nombre completo").fill(nombre);
  await page.getByRole("button", { name: "Registrar chofer" }).click();
  await page.waitForURL(/ok=chofer-registrado/);
  await page
    .getByRole("link", { name: `Corregir los datos de ${nombre}` })
    .click();
  await page.getByLabel("PIN de 4 números").fill("4815");
  await page.getByRole("button", { name: "Asignar PIN" }).click();
  await page.waitForURL(/ok=pin-asignado/);

  await page.goto(urlDe("motul", "/flotilla/vehiculos/alta"));
  await page.getByLabel("Número económico").fill(numero);
  await page.getByLabel("Placas").fill("YUC-456");
  await page.getByLabel("Marca y modelo").fill("Nissan NP300");
  await page.getByLabel("Tipo").selectOption("CAMIONETA");
  await page.getByLabel("Kilometraje actual").fill("2000");
  await page.getByRole("button", { name: "Registrar vehículo" }).click();
  await page.waitForURL(/ok=vehiculo-registrado/);
  await page
    .getByRole("link", { name: new RegExp(`ficha de ${numero}`) })
    .click();
  await page.waitForURL(/\/flotilla\/vehiculos\/[0-9a-f-]{36}/);
  const vehiculoId = page.url().split("/vehiculos/")[1]?.split("?")[0] ?? "";

  const chofer = await browser.newContext({ javaScriptEnabled: false });
  const celular = await chofer.newPage();
  await celular.goto(urlDe("motul", `/chofer/${vehiculoId}`));
  await expect(celular.getByRole("heading", { name: numero })).toBeVisible();
  const salida = celular.locator("form").filter({ hasText: "Guardar salida" });

  await salida.getByLabel(corto).check();
  await salida.getByLabel("Su PIN de 4 números").fill("1111");
  await salida.getByLabel("Motivo").selectOption("OBRA_PUBLICA");
  await salida.getByLabel("¿A dónde va?").fill("Kini");
  await salida.getByLabel("Km del tablero al salir").fill("2010");
  await salida.getByLabel("Foto del tablero").setInputFiles(TABLERO);
  await salida.getByRole("button", { name: "Guardar salida" }).click();
  await celular.waitForURL(/error=pin-incorrecto/);
  await expect(celular.getByText("El PIN no coincide")).toBeVisible();

  const otra = celular.locator("form").filter({ hasText: "Guardar salida" });
  await otra.getByLabel(corto).check();
  await otra.getByLabel("Su PIN de 4 números").fill("4815");
  await otra.getByLabel("Motivo").selectOption("OBRA_PUBLICA");
  await otra.getByLabel("¿A dónde va?").fill("Kini");
  await otra.getByLabel("Km del tablero al salir").fill("2010");
  await otra.getByLabel("Foto del tablero").setInputFiles(TABLERO);
  await otra.getByRole("button", { name: "Guardar salida" }).click();
  await celular.waitForURL(/ok=salida-registrada/);

  const regreso = celular
    .locator("form")
    .filter({ hasText: "Guardar regreso" });
  await regreso.getByLabel(corto).check();
  await regreso.getByLabel("Su PIN de 4 números").fill("4815");
  await regreso.getByLabel("Km del tablero al regresar").fill("2060");
  await regreso.getByLabel("Foto del tablero").setInputFiles(TABLERO);
  await regreso.getByRole("button", { name: "Guardar regreso" }).click();
  await celular.waitForURL(/ok=regreso-registrado/);
  await expect(celular.getByRole("heading", { name: "Salgo" })).toBeVisible();
  await chofer.close();

  await page.goto(urlDe("motul", `/flotilla?vehiculoId=${vehiculoId}`));
  const fila = page.getByRole("listitem").filter({ hasText: numero }).first();
  await expect(fila).toContainText("Capturado por el chofer");
  await expect(
    fila.getByRole("link", { name: "Ver foto: Salida" }),
  ).toBeVisible();
});
