import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const cookieMock = vi.hoisted(() => vi.fn((): string | undefined => undefined));

vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-xula-ruta": "/padron" }),
  cookies: async () => ({
    get: (nombre: string) => {
      const valor = nombre === "lateral" ? cookieMock() : undefined;
      return valor === undefined ? undefined : { name: nombre, value: valor };
    },
  }),
}));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
  redirect: () => {
    throw new Error("NEXT_REDIRECT");
  },
  usePathname: () => null,
}));
vi.mock("@/shared/auth", () => ({
  contextoActual: async () => ({
    usuario: { id: "u1", rol: "ADMIN_MUNICIPAL" },
  }),
  contextoDeCambioDeClave: async () => null,
  RUTA_DE_CAMBIO_DE_CLAVE: "/cambiar-contrasenia",
}));
vi.mock("@/shared/tenancy/contexto", () => ({
  superficieActual: async () => "ayuntamiento",
  exigirAyuntamiento: async () => ({ nombre: "Motul", marca: {} }),
}));

const { default: LayoutDePanel } = await import("./layout");

const lateral = async () => {
  const html = renderToStaticMarkup(
    await LayoutDePanel({ children: <p>contenido</p> }),
  );
  return html.slice(html.indexOf("<aside"), html.indexOf("</aside>"));
};

describe("layout del panel, el lateral plegable", () => {
  beforeEach(() => cookieMock.mockReset().mockReturnValue(undefined));

  it("sin preferencia guardada el lateral arranca abierto", async () => {
    const html = await lateral();

    expect(html).toMatch(/<aside[^>]*data-lateral="abierto"/);
    expect(html).toMatch(
      /<button[^>]*aria-expanded="true"[^>]*>.*Contraer menú/,
    );
  });

  // Lo lee el servidor: si lo aplicara el cliente al hidratar, el lateral
  // se veria abierto y se plegaria medio segundo despues en cada pantalla.
  it("con la cookie del pliegue el servidor ya lo pinta plegado", async () => {
    cookieMock.mockReturnValue("plegado");

    const html = await lateral();

    expect(html).toMatch(/<aside[^>]*data-lateral="plegado"/);
    expect(html).toMatch(
      /<button[^>]*aria-expanded="false"[^>]*>.*Expandir menú/,
    );
  });

  it("plegado, cada modulo conserva su nombre para el lector de pantalla", async () => {
    cookieMock.mockReturnValue("plegado");

    const html = await lateral();

    const enlace = /<a[^>]*href="\/padron"[^>]*>.*?<\/a>/.exec(html)?.[0];

    expect(enlace).toContain("Padrón</span>");
    expect(enlace).toContain('title="Padrón"');
  });

  it("un valor desconocido en la cookie se lee como abierto", async () => {
    cookieMock.mockReturnValue("cualquier-cosa");

    expect(await lateral()).toMatch(/<aside[^>]*data-lateral="abierto"/);
  });
});
