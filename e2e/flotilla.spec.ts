import { randomBytes } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { accederAMotul } from "./acceder";
import { urlDe } from "./municipios";

/**
 * S3-S7 de `flotilla` contra la aplicacion construida, todo por el POST
 * nativo: alta de unidad y chofer, salida, un regreso rechazado por km, el
 * regreso bueno y la ficha con lo recorrido en el mes.
 */

test.describe.configure({ mode: "serial" });

const marca = randomBytes(3).toString("hex").toUpperCase();
const numero = `E2E-${marca}`;
const chofer = `Chofer ${marca}`;

async function altaDeUnidadYChofer(page: Page) {
  await page.goto(urlDe("motul", "/flotilla/vehiculos/alta"));
  await page.getByLabel("Número económico").fill(numero);
  await page.getByLabel("Placas").fill("yuc-123");
  await page.getByLabel("Marca y modelo").fill("Nissan NP300 2019");
  await page.getByLabel("Tipo").selectOption("CAMIONETA");
  await page.getByLabel("Kilometraje actual").fill("12480");
  await page.getByRole("button", { name: "Registrar vehículo" }).click();
  await page.waitForURL(/ok=vehiculo-registrado/);

  await page.goto(urlDe("motul", "/flotilla/choferes/alta"));
  await page.getByLabel("Nombre completo").fill(chofer);
  await page.getByRole("button", { name: "Registrar chofer" }).click();
  await page.waitForURL(/ok=chofer-registrado/);
}

test("alta de unidad: el numero repetido vuelve con su mensaje", async ({
  page,
}) => {
  await accederAMotul(page);
  await altaDeUnidadYChofer(page);
  await expect(page.getByText("Chofer registrado.")).toBeVisible();

  await page.goto(urlDe("motul", "/flotilla/vehiculos"));
  const fila = page.getByRole("link", {
    name: new RegExp(`ficha de ${numero}`),
  });
  await expect(fila).toContainText("Nissan NP300 2019 · YUC-123");
  await expect(fila).toContainText("12,480 km");
  await expect(fila).toContainText("Disponible");

  await page.goto(urlDe("motul", "/flotilla/vehiculos/alta"));
  await page.getByLabel("Número económico").fill(numero.toLowerCase());
  await page.getByLabel("Placas").fill("YUC-999");
  await page.getByLabel("Marca y modelo").fill("Otra unidad");
  await page.getByLabel("Tipo").selectOption("CAMION");
  await page.getByLabel("Kilometraje actual").fill("10");
  await page.getByRole("button", { name: "Registrar vehículo" }).click();

  await page.waitForURL(/error=numero-duplicado/);
  await expect(
    page.getByText("Ya hay un vehículo activo con ese número económico"),
  ).toBeVisible();
});

test("salida, regreso rechazado por km y regreso bueno", async ({ page }) => {
  await accederAMotul(page);

  await page.goto(urlDe("motul", "/flotilla/salida"));
  const unidad = page.getByLabel("Vehículo");
  const valor = await unidad
    .locator("option", { hasText: numero })
    .getAttribute("value");
  await unidad.selectOption(valor ?? "");
  await page.getByLabel("Chofer").selectOption({ label: chofer });
  await page.getByLabel("Motivo").selectOption("OBRA_PUBLICA");
  await page.getByLabel("Km al salir").fill("12500");
  await page.getByLabel("Destino").fill("Comisaría Kini");
  await page.getByRole("button", { name: "Registrar salida" }).click();

  await page.waitForURL(/ok=salida-registrada/);
  const enCamino = page.getByRole("link", {
    name: new RegExp(`regreso de ${numero}`),
  });
  await enCamino.click();

  await page.getByLabel("Km al regresar").fill("12499");
  await page.getByRole("button", { name: "Registrar regreso" }).click();
  await page.waitForURL(/error=km-de-llegada-menor/);
  await expect(
    page.getByText("El kilometraje de llegada es menor que el de salida."),
  ).toBeVisible();

  await page.getByLabel("Km al regresar").fill("12560");
  await page.getByRole("button", { name: "Registrar regreso" }).click();
  await page.waitForURL(/ok=regreso-registrado/);
  await expect(
    page.getByRole("link", { name: new RegExp(`regreso de ${numero}`) }),
  ).toHaveCount(0);
});

test("la ficha suma lo recorrido en el mes", async ({ page }) => {
  await accederAMotul(page);
  await page.goto(urlDe("motul", "/flotilla/vehiculos"));
  await page
    .getByRole("link", { name: new RegExp(`ficha de ${numero}`) })
    .click();

  await expect(page.getByRole("heading", { level: 1 })).toHaveText(numero);
  await expect(
    page.getByText("Recorrido este mes").locator(".."),
  ).toContainText("60 km");
  await expect(
    page.getByRole("list", { name: "Últimos viajes de la unidad" }),
  ).toContainText("Comisaría Kini");
});

test("corregir la unidad desde su ficha y al chofer desde el listado", async ({
  page,
}) => {
  await accederAMotul(page);

  await page.goto(urlDe("motul", "/flotilla/vehiculos"));
  await page
    .getByRole("link", { name: new RegExp(`ficha de ${numero}`) })
    .click();
  await page.getByRole("link", { name: "Corregir datos" }).click();
  await expect(page.getByLabel("Número económico")).toHaveValue(numero);
  await expect(page.getByLabel("Kilometraje actual")).toHaveCount(0);
  await page.getByLabel("Marca y modelo").fill("Nissan NP300 2020");
  await page.getByRole("button", { name: "Guardar corrección" }).click();

  await page.waitForURL(/ok=vehiculo-corregido/);
  await expect(page.getByText("Datos del vehículo corregidos.")).toBeVisible();
  await expect(page.getByText("Nissan NP300 2020")).toBeVisible();

  await page.goto(urlDe("motul", "/flotilla/choferes"));
  await page
    .getByRole("link", { name: `Corregir los datos de ${chofer}` })
    .click();
  await page.getByLabel("Nombre completo").fill(`${chofer} Pech`);
  await page.getByRole("button", { name: "Guardar corrección" }).click();

  await page.waitForURL(/ok=chofer-corregido/);
  // La baja de la misma pantalla tambien lo ofrece: se busca su fila.
  await expect(
    page.getByRole("link", { name: `Corregir los datos de ${chofer} Pech` }),
  ).toBeVisible();
});

test("sin JavaScript, el alta de chofer y su baja con casilla son POST nativos", async ({
  page,
  browser,
}) => {
  const nombre = `Sin JS ${marca}`;
  // El acceso necesita JavaScript; la sesion pasa a un contexto sin el.
  await accederAMotul(page);
  const contexto = await browser.newContext({
    javaScriptEnabled: false,
    storageState: await page.context().storageState(),
  });

  try {
    const sinJs = await contexto.newPage();
    await sinJs.goto(urlDe("motul", "/flotilla/choferes/alta"));
    await sinJs.getByLabel("Nombre completo").fill(nombre);
    await sinJs.getByRole("button", { name: "Registrar chofer" }).click();
    await sinJs.waitForURL(/ok=chofer-registrado/);

    await sinJs
      .getByLabel("Chofer", { exact: true })
      .selectOption({ label: nombre });
    await sinJs.getByLabel(/Confirmo la baja/).check();
    await sinJs.getByRole("button", { name: "Dar de baja" }).click();
    await sinJs.waitForURL(/ok=chofer-dado-de-baja/);
    await expect(sinJs.getByText("Chofer dado de baja.")).toBeVisible();
  } finally {
    await contexto.close();
  }
});
