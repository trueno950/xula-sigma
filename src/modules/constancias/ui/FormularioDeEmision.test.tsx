import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { VistaPreviaDeConstancia } from "../application/vistaPreviaDeConstancia";

vi.mock("./actions/emitirConstanciaAction", () => ({
  emitirConstanciaAction: "emitir-action",
}));

const { FormularioDeEmision } = await import("./FormularioDeEmision");

const VISTA: VistaPreviaDeConstancia = {
  municipio: "Motul",
  titular: { nombreCompleto: "Guadalupe Kumul Poot" },
  direccion: {
    texto: "Calle 20 101, Colonia Centro, Motul",
    desdeEn: "2026-10-01",
  },
  firmante: { nombre: "Maria Poot", cargo: "Secretaria Municipal" },
};

type Extra = Partial<
  Pick<Parameters<typeof FormularioDeEmision>[0], "tipo" | "dependiente">
>;

const pintar = (
  vista: Partial<VistaPreviaDeConstancia> = {},
  extra: Extra = {},
) =>
  renderToStaticMarkup(
    <FormularioDeEmision
      personaId="persona-1"
      vista={{ ...VISTA, ...vista }}
      tipo={extra.tipo ?? "VECINDAD"}
      dependiente={extra.dependiente}
      hrefCambiarDependiente="/constancias/emitir?personaId=persona-1&tipo=DEPENDENCIA_ECONOMICA"
    />,
  );

beforeEach(() => {
  vi.useFakeTimers();
  // El 18 de noviembre de 2026, hora de Merida: 18 dias despues del 1 de
  // octubre, que es el ejemplo de S6.
  vi.setSystemTime(new Date("2026-11-18T18:00:00.000Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("FormularioDeEmision", () => {
  /** S10: el envio sigue siendo el POST nativo de la Server Action. */
  it("sigue siendo un formulario nativo de la accion de emision", () => {
    const html = pintar();

    expect(html).toContain('action="emitir-action"');
    expect(html).toContain('name="personaId"');
    expect(html).toContain("Emitir constancia</button>");
  });

  /** S5: lo que se va a imprimir se lee antes de confirmar, no despues. */
  it("muestra la hoja de la constancia con los datos de la vista previa", () => {
    const html = pintar();

    expect(html).toContain("Constancia de vecindad");
    expect(html).toContain("A quien corresponda:");
    expect(html).toContain("Guadalupe Kumul Poot");
    expect(html).toContain("Maria Poot");
  });

  /**
   * S6: el aviso deja de estar en letra chica y dice cuanto tiempo lleva la
   * persona ahi, para que la operadora compruebe la fecha de un vistazo.
   */
  it("el aviso dice cuanto tiempo lleva la persona en su domicilio", () => {
    const html = pintar();

    expect(html).toContain("Reside ahí desde el 1 oct 2026: 1 mes y 17 días.");
    expect(html).toContain(
      "El sistema no aplica un periodo mínimo: verifique la fecha antes de confirmar.",
    );
  });

  /** La fecha se escribe como fecha civil: nunca el ISO crudo de la base. */
  it("no deja ver la fecha civil en formato ISO", () => {
    expect(pintar()).not.toContain("2026-10-01");
  });

  it("sin residencia vigente no hay hoja y se avisa el bloqueo", () => {
    const html = pintar({ direccion: null });

    expect(html).toContain(
      "No hay una residencia vigente registrada para esta persona.",
    );
    expect(html).not.toContain("Quien suscribe hace constar que");
    expect(html).not.toContain("no aplica un periodo mínimo");
  });

  it("manda el tipo elegido junto con la persona", () => {
    expect(pintar({}, { tipo: "RESIDENCIA" })).toContain(
      'name="tipo" value="RESIDENCIA"',
    );
  });

  it("origen pide localidad y fecha de nacimiento", () => {
    const html = pintar({}, { tipo: "ORIGEN" });

    expect(html).toContain('name="lugarDeNacimiento"');
    expect(html).toContain('name="fechaDeNacimiento"');
    expect(html).toContain("[localidad de nacimiento]");
  });

  it("bajos recursos pide para que se pide", () => {
    expect(pintar({}, { tipo: "BAJOS_RECURSOS" })).toContain('name="fin"');
  });

  // Con `required` el navegador frena el envio con su mensaje y en su
  // idioma; sin el, el servidor contesta en español (S8).
  it.each([
    ["BAJOS_RECURSOS", undefined],
    ["DEPENDENCIA_ECONOMICA", { id: "persona-2", nombreCompleto: "Ana Kumul" }],
    ["ORIGEN", undefined],
  ] as const)(
    "los campos de %s no piden validacion del navegador",
    (tipo, dependiente) => {
      const html = pintar(
        {},
        { tipo, ...(dependiente ? { dependiente } : {}) },
      );

      expect(html).not.toMatch(/<(select|input)[^>]*\srequired/);
    },
  );

  // Sin dependiente no hay constancia que emitir: el boton apareceria para
  // fallar despues de enviar.
  it("dependencia sin dependiente elegido no ofrece emitir", () => {
    const html = pintar({}, { tipo: "DEPENDENCIA_ECONOMICA" });

    expect(html).not.toContain("Emitir constancia");
    expect(html).not.toContain('name="parentesco"');
  });

  it("dependencia con dependiente lo nombra y pide el parentesco", () => {
    const html = pintar(
      {},
      {
        tipo: "DEPENDENCIA_ECONOMICA",
        dependiente: { id: "persona-2", nombreCompleto: "Ana Kumul" },
      },
    );

    expect(html).toContain('name="dependienteId" value="persona-2"');
    expect(html).toContain('name="parentesco"');
    expect(html).toContain("Ana Kumul");
    expect(html).toContain("Emitir constancia");
  });
});
