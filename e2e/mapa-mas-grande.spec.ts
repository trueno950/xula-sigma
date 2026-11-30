import { expect, type Page, test } from "@playwright/test";
import { accederAMotul } from "./acceder";
import {
  liberarVentanaDeRitmo,
  prepararEscenario,
  type Scenario,
} from "./calles.fixture";
import { urlDe } from "./municipios";

/**
 * Ver el mapa mas grande: plegar el lateral, ocultar el listado y cambiar el
 * fondo. Los tiles se responden aca con un PNG vacio: lo que se prueba es que
 * se pidan al servicio del fondo elegido, no que el servicio conteste.
 */
let escenario: Scenario;

test.use({ viewport: { width: 1440, height: 900 } });

test.beforeAll(async () => {
  await liberarVentanaDeRitmo();
  escenario = await prepararEscenario({ tipoDeRaiz: "comisaria" });
});

const PNG_VACIO = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64",
);

const TILES = /openstreetmap\.org|arcgisonline\.com|opentopomap\.org/;

async function abrirMapa(page: Page): Promise<string[]> {
  const pedidos: string[] = [];
  await page.route(TILES, (ruta) => {
    pedidos.push(ruta.request().url());
    return ruta.fulfill({ contentType: "image/png", body: PNG_VACIO });
  });
  await accederAMotul(page);
  await page.goto(
    urlDe("motul", `/mapa-operativo?lugar=${escenario.origenId}`),
  );
  await expect(
    page.getByRole("region", { name: /Mapa con los marcadores/ }),
  ).toHaveAttribute("data-limites");
  return pedidos;
}

const anchoDelMapa = (page: Page) =>
  page
    .locator(".leaflet-container")
    .evaluate((mapa) => mapa.getBoundingClientRect().width);

test("plegar el menu y ocultar el listado ensanchan el mapa, y el pliegue sigue al navegar", async ({
  page,
}) => {
  await abrirMapa(page);
  const inicial = await anchoDelMapa(page);

  await page.getByRole("button", { name: "Contraer menú" }).click();
  await expect.poll(() => anchoDelMapa(page)).toBeGreaterThan(inicial + 150);
  const sinMenu = await anchoDelMapa(page);

  await page.getByRole("button", { name: "Ocultar listado" }).click();
  await expect(
    page.getByRole("region", { name: "Calles del mapa" }),
  ).toBeHidden();
  await expect.poll(() => anchoDelMapa(page)).toBeGreaterThan(sinMenu + 300);
  // Leaflet supo que su caja cambio: los tiles cubren el ancho nuevo.
  await expect
    .poll(() =>
      page.locator(".leaflet-container").evaluate((mapa) => mapa.clientWidth),
    )
    .toBeGreaterThan(sinMenu + 300);

  await page.getByRole("button", { name: "Mostrar listado" }).click();
  await expect(
    page.getByRole("region", { name: "Calles del mapa" }),
  ).toBeVisible();

  await page.goto(urlDe("motul", "/reportes"));
  await expect(page.locator("aside")).toHaveAttribute(
    "data-lateral",
    "plegado",
  );
  await expect(page.getByRole("link", { name: "Reportes" })).toBeVisible();

  await page.getByRole("button", { name: "Expandir menú" }).click();
  await expect(page.locator("aside")).toHaveAttribute(
    "data-lateral",
    "abierto",
  );
});

test.describe("el fondo del mapa", () => {
  for (const [boton, servicio] of [
    ["Satélite", "arcgisonline.com"],
    ["Relieve", "opentopomap.org"],
  ] as const) {
    test(`«${boton}» pide los tiles a ${servicio} y queda marcado`, async ({
      page,
    }) => {
      const pedidos = await abrirMapa(page);
      expect(pedidos.some((url) => url.includes("openstreetmap.org"))).toBe(
        true,
      );

      await page.getByRole("button", { name: boton }).click();

      await expect(page.getByRole("button", { name: boton })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect
        .poll(() => pedidos.some((url) => url.includes(servicio)))
        .toBe(true);
    });
  }
});
