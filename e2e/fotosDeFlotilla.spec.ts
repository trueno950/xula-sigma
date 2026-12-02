import { randomBytes } from "node:crypto";
import { expect, test } from "@playwright/test";
import { accederAMotul } from "./acceder";
import { urlDe } from "./municipios";

/**
 * S2 y S3 de `captura-de-chofer`: una carga con la foto del ticket guarda la
 * foto, el listado la enlaza y la ruta del servidor la entrega solo con
 * sesion. El almacen es el de memoria (`XULA_ALMACEN_EN_MEMORIA`).
 */

const numero = `FOT-${randomBytes(3).toString("hex").toUpperCase()}`;
/** La firma de un JPEG basta: el servidor revisa la firma, no la decodifica. */
const TICKET = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46]);

test("una carga con la foto del ticket la enlaza y la entrega con sesion", async ({
  page,
  browser,
}) => {
  await accederAMotul(page);
  await page.goto(urlDe("motul", "/flotilla/vehiculos/alta"));
  await page.getByLabel("Número económico").fill(numero);
  await page.getByLabel("Placas").fill("YUC-777");
  await page.getByLabel("Marca y modelo").fill("Nissan NP300");
  await page.getByLabel("Tipo").selectOption("CAMIONETA");
  await page.getByLabel("Kilometraje actual").fill("5000");
  await page.getByRole("button", { name: "Registrar vehículo" }).click();
  await page.waitForURL(/ok=vehiculo-registrado/);

  await page.goto(urlDe("motul", "/flotilla/combustible/carga"));
  const unidad = page.getByLabel("Vehículo");
  const valor = await unidad
    .locator("option", { hasText: numero })
    .getAttribute("value");
  await unidad.selectOption(valor ?? "");
  await page.getByLabel("Litros cargados").fill("35");
  await page.getByLabel("Km del odómetro").fill("5300");
  await page.getByLabel("Folio del vale o ticket").fill("F-1");
  await page.getByLabel("Foto del ticket o vale").setInputFiles({
    name: "ticket.jpg",
    mimeType: "image/jpeg",
    buffer: TICKET,
  });
  await page.getByRole("button", { name: "Registrar carga" }).click();
  await page.waitForURL(/ok=carga-registrada/);

  const fila = page
    .getByRole("list", { name: "Cargas de combustible" })
    .getByRole("listitem")
    .filter({ hasText: numero });
  const enlace = fila.getByRole("link", { name: "Ver foto: Ticket" });
  await expect(enlace).toBeVisible();
  await expect(fila.getByText("Odómetro")).toHaveCount(0);

  const ruta = (await enlace.getAttribute("href")) ?? "";
  const conSesion = await page.request.get(urlDe("motul", ruta));
  expect(conSesion.status()).toBe(200);
  expect(conSesion.headers()["content-type"]).toBe("image/jpeg");
  expect(Buffer.from(await conSesion.body())).toEqual(TICKET);

  const anonimo = await browser.newContext();
  const sinSesion = await anonimo.request.get(urlDe("motul", ruta), {
    maxRedirects: 0,
  });
  expect(sinSesion.status()).toBe(401);
  await anonimo.close();
});
