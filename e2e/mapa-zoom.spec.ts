import { expect, type Locator, type Page, test } from "@playwright/test";
import postgres from "postgres";
import { accederAMotul } from "./acceder";
import {
  liberarVentanaDeRitmo,
  prepararEscenario,
  type Scenario,
} from "./calles.fixture";
import { MUNICIPIOS, urlDe } from "./municipios";

/**
 * `odd/tasks/mapa-zoom-y-agrupacion.md`: el zoom, el pin de una calle con
 * varios hechos y las capas, en un navegador de verdad. La agrupacion por
 * cercania (S9-S10) se prueba con el doble de Leaflet: el escenario solo
 * dibuja una calle y sembrar dos vecinas no prueba nada que el doble no.
 *
 * El escenario siembra en la calle del reporte un reporte `RECIBIDO` y una
 * obra `PLANIFICADA`: dos estados, dos recursos, dos tipos, y un solo avance
 * -los dos estan sin atender-, asi que comparten color.
 */
let escenario: Scenario;

test.beforeAll(async () => {
  await liberarVentanaDeRitmo();
  escenario = await prepararEscenario({ tipoDeRaiz: "comisaria" });
});

const mapa = (page: Page) =>
  page.getByRole("region", { name: /Mapa con los marcadores del municipio/ });
const zoomDe = async (region: Locator) =>
  Number(await region.getAttribute("data-zoom"));
const pinDeLaCalle = (page: Page) =>
  mapa(page).locator(".leaflet-marker-icon").first();

async function abrirMapa(page: Page, consulta = ""): Promise<Locator> {
  await accederAMotul(page);
  await page.goto(
    urlDe("motul", `/mapa-operativo?lugar=${escenario.origenId}${consulta}`),
  );
  const region = mapa(page);
  await expect(region).toHaveAttribute("data-limites");
  return region;
}

test("elegir una fila acerca el mapa a su calle y «Ver todo el territorio» vuelve (S2, S3)", async ({
  page,
}) => {
  const region = await abrirMapa(page);
  const zoomMinimo = Number(await region.getAttribute("data-min-zoom"));
  await expect.poll(() => zoomDe(region)).toBe(zoomMinimo);

  await page.locator("[data-calle]").first().getByRole("button").click();

  await expect.poll(() => zoomDe(region)).toBe(17);
  await expect(pinDeLaCalle(page)).toHaveAttribute("data-elegida", "1");
  await expect(page.locator(".leaflet-popup-content")).toBeVisible();

  await page.getByRole("button", { name: "Ver todo el territorio" }).click();
  await expect.poll(() => zoomDe(region)).toBe(zoomMinimo);
});

test("la rueda no hace zoom hasta hacer clic en el mapa (S4)", async ({
  page,
}) => {
  const region = await abrirMapa(page);
  const caja = await region.boundingBox();
  if (!caja) throw new Error("El mapa no se dibujó.");
  const zoomInicial = await zoomDe(region);
  // Una esquina sin pin, sin leyenda, sin controles: abajo a la derecha.
  const esquina = { x: caja.width - 24, y: caja.height - 24 };

  await page.mouse.move(caja.x + esquina.x, caja.y + esquina.y);
  await page.mouse.wheel(0, -400);
  await expect(region).toHaveAttribute("data-rueda", "apagada");
  expect(await zoomDe(region)).toBe(zoomInicial);

  await region.click({ position: esquina });
  await expect(region).toHaveAttribute("data-rueda", "encendida");
  await page.mouse.wheel(0, -400);
  await expect.poll(() => zoomDe(region)).toBeGreaterThan(zoomInicial);
});

test("el pin de una calle con reporte y obra dice cuantos hechos, su avance y la obra (S5, S6, S8)", async ({
  page,
}) => {
  await abrirMapa(page);
  const pin = pinDeLaCalle(page);

  await expect(pin.locator('[data-hechos="2"]')).toHaveText("2");
  // El aro se reparte por color, y sin atender es uno solo para los dos
  // recursos (`coloresDeEstado.ts`): no hay porciones que repartir.
  await expect(pin.locator("[data-estados]")).toHaveCount(0);
  await expect(pin.locator('[data-mixto="1"]')).toHaveCount(1);

  await pin.click();
  await expect(page.locator(".leaflet-popup-content")).toContainText(
    "2 hechos en esta calle · 1 reporte · 1 obra",
  );
});

test("«Solo obras» por la URL deja solo las obras y su chip la quita (S11)", async ({
  page,
}) => {
  await abrirMapa(page, "&recurso=INTERVENCION");
  const resumen = page.getByRole("region", { name: "Resumen del mapa" });

  await expect(resumen).toContainText("2 hechos");
  const chip = page.getByRole("link", { name: /Mostrar: Solo obras/ });
  await expect(chip).toBeVisible();

  await chip.click();
  await expect(page).not.toHaveURL(/recurso=/);
  await expect(page).toHaveURL(new RegExp(`lugar=${escenario.origenId}`));
  await expect(resumen).toContainText("3 hechos");
});

/** Cambia el estado de la obra del escenario por debajo de la pantalla. */
async function ponerObraEnEjecucion(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Falta DATABASE_URL para el E2E.");
  const app = postgres(url, { max: 1 });
  try {
    await app.begin(async (tx) => {
      await tx`SELECT set_config('app.tenant', ${MUNICIPIOS.motul.id}, true)`;
      const filas = await tx`
        UPDATE intervenciones SET estado = 'EN_EJECUCION'
         WHERE id = ${escenario.intervencionId}
      `;
      if (filas.count !== 1)
        throw new Error("La obra del escenario no se actualizó.");
    });
  } finally {
    await app.end();
  }
}

/**
 * S1: el caso que antes perdia el zoom. Un refresco sin cambios ya conservaba
 * el mapa (`mapa-operativo.spec.ts`); uno con datos distintos lo desmontaba,
 * porque la huella del mapa incluia los pines. Va al final del archivo: es el
 * unico test que cambia el escenario.
 */
test("un refresco con datos distintos redibuja los pines y conserva el zoom (S1)", async ({
  page,
}) => {
  const region = await abrirMapa(page);
  const zoomMinimo = Number(await region.getAttribute("data-min-zoom"));
  await region.getByRole("button", { name: "Zoom in" }).click();
  await expect.poll(() => zoomDe(region)).toBe(zoomMinimo + 1);
  const alejar = region.getByRole("button", { name: "Zoom out" });
  await alejar.evaluate((nodo) => nodo.setAttribute("data-mapa-original", ""));

  // La leyenda arranca plegada: se espera a que el cliente la pliegue y se
  // abre con un clic, como lo haria la operadora.
  const leyenda = page.getByRole("region", { name: "Leyenda del mapa" });
  await expect(leyenda.locator("details").first()).toHaveJSProperty(
    "open",
    false,
  );
  await leyenda.locator("summary").first().click();

  await ponerObraEnEjecucion();
  await page.getByRole("button", { name: "Actualizar ahora" }).click();
  // Los datos nuevos llegaron cuando la leyenda ya cuenta el estado nuevo.
  await expect(
    page.getByRole("list", { name: "Conteo por estado" }),
  ).toContainText("En ejecución");

  await pinDeLaCalle(page).click();
  await expect(page.locator(".leaflet-popup-content")).toContainText(
    "En ejecución",
  );
  await expect(region.locator("[data-mapa-original]")).toHaveCount(1);
  expect(await zoomDe(region)).toBe(zoomMinimo + 1);
});
