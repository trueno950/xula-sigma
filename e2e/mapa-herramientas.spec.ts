import { expect, type Locator, type Page, test } from "@playwright/test";
import { accederAMotul } from "./acceder";
import {
  liberarVentanaDeRitmo,
  prepararEscenario,
  type Scenario,
} from "./calles.fixture";
import { urlDe } from "./municipios";

/**
 * `odd/tasks/herramientas-del-mapa.md`: pantalla completa, escala, mi
 * ubicacion, capas, medir e imprimir, en un navegador de verdad. Los tiles se
 * responden con un PNG vacio: lo que se prueba es el mapa, no OpenStreetMap.
 */
let escenario: Scenario;

test.use({
  viewport: { width: 1440, height: 900 },
  permissions: ["geolocation"],
});

test.beforeAll(async () => {
  await liberarVentanaDeRitmo();
  escenario = await prepararEscenario({ tipoDeRaiz: "comisaria" });
});

const PNG_VACIO = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64",
);

async function abrirMapa(page: Page): Promise<Locator> {
  await page.route(
    /openstreetmap\.org|arcgisonline\.com|opentopomap\.org/,
    (ruta) => ruta.fulfill({ contentType: "image/png", body: PNG_VACIO }),
  );
  await accederAMotul(page);
  await page.goto(
    urlDe("motul", `/mapa-operativo?lugar=${escenario.origenId}`),
  );
  const region = page.getByRole("region", { name: /Mapa con los marcadores/ });
  await expect(region).toHaveAttribute("data-limites");
  return region;
}

const herramienta = (page: Page, nombre: string) =>
  page
    .getByRole("toolbar", { name: "Herramientas del mapa" })
    .getByRole("button", { name: nombre });

test("la escala del mapa esta en metros (S2)", async ({ page }) => {
  await abrirMapa(page);

  await expect(page.locator(".leaflet-control-scale-line")).toHaveText(
    /\d+ (m|km)$/,
  );
});

test("pantalla completa pone la caja del mapa a toda la pantalla y el mismo boton la saca (S1)", async ({
  page,
}) => {
  await abrirMapa(page);

  await herramienta(page, "Pantalla completa").click();
  await expect
    .poll(() => page.evaluate(() => document.fullscreenElement?.tagName))
    .toBe("FIGURE");
  await expect(herramienta(page, "Salir de pantalla completa")).toBeVisible();

  await herramienta(page, "Salir de pantalla completa").click();
  await expect
    .poll(() => page.evaluate(() => document.fullscreenElement))
    .toBeNull();
});

test("mi ubicacion dentro del territorio pone el punto y acerca (S3)", async ({
  page,
  context,
}) => {
  const region = await abrirMapa(page);
  const limites = (await region.getAttribute("data-limites")) ?? "";
  const [sur = 0, oeste = 0, norte = 0, este = 0] = limites
    .split(",")
    .map(Number);
  await context.setGeolocation({
    latitude: (sur + norte) / 2,
    longitude: (oeste + este) / 2,
  });

  await herramienta(page, "Mi ubicación").click();

  await expect(region.locator("path.leaflet-interactive")).toHaveCount(1);
  await expect
    .poll(async () => Number(await region.getAttribute("data-zoom")))
    .toBeGreaterThanOrEqual(17);
});

test("mi ubicacion fuera del territorio lo avisa (S3)", async ({
  page,
  context,
}) => {
  await abrirMapa(page);
  await context.setGeolocation({ latitude: 19.43, longitude: -99.13 });

  await herramienta(page, "Mi ubicación").click();

  await expect(
    page.getByText(
      "Su ubicación está fuera del territorio que muestra el mapa.",
    ),
  ).toBeVisible();
});

test("las capas prenden el calor y los nombres, y apagan los pines (S4, S5, S6)", async ({
  page,
}) => {
  const region = await abrirMapa(page);
  await page.getByLabel("Capas", { exact: true }).click();

  await page.getByLabel("Mapa de calor").check();
  await expect(region.locator("canvas")).toHaveCount(1);

  await page.getByLabel("Nombres de calles").check();
  await expect(region.locator(".mapa-operativo-nombre").first()).toBeVisible();

  await page.getByLabel("Pines").uncheck();
  await expect(region.locator(".leaflet-marker-icon")).toHaveCount(0);
  await page.getByLabel("Mapa de calor").uncheck();
  await expect(region.locator("canvas")).toHaveCount(0);
});

test("medir suma puntos con cada clic y dice distancia y area (S7)", async ({
  page,
}) => {
  const region = await abrirMapa(page);
  await herramienta(page, "Medir distancia y área").click();
  await expect(
    page.getByText("Haga clic en el mapa para marcar puntos."),
  ).toBeVisible();

  const caja = await region.boundingBox();
  if (!caja) throw new Error("El mapa no tiene caja.");
  for (const [x, y] of [
    [0.5, 0.35],
    [0.7, 0.35],
    [0.7, 0.55],
  ] as const) {
    await page.mouse.click(caja.x + caja.width * x, caja.y + caja.height * y);
  }

  await expect(page.locator("output")).toHaveText(
    /Distancia: [\d.]+ (m|km) · Área: [\d.]+ (m²|ha)/,
  );

  await herramienta(page, "Medir distancia y área").click();
  await expect(page.locator("output")).toHaveCount(0);
});

test("al imprimir queda solo el mapa, sin menus ni botones (S8)", async ({
  page,
}) => {
  await abrirMapa(page);

  await page.emulateMedia({ media: "print" });

  await expect(
    page.getByRole("figure", { name: "Mapa de hechos por calle" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Mapa operativo" }),
  ).toBeHidden();
  await expect(
    page.getByRole("toolbar", { name: "Herramientas del mapa" }),
  ).toBeHidden();
  await expect(
    page.getByRole("button", { name: "Ver todo el territorio" }),
  ).toBeHidden();
});
