import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("./actions/darDeBajaPersonaAction", () => ({
  darDeBajaPersonaAction: "baja-action",
}));

const { DarDeBajaPersona } = await import("./DarDeBajaPersona");

const PERSONA = {
  id: "11111111-1111-4111-8111-111111111111",
  nombres: "José Armando",
  primerApellido: "May",
  segundoApellido: "Canul",
};

describe("DarDeBajaPersona", () => {
  it("nombra a la persona, avisa que la residencia se cierra y no se envía sola", () => {
    const html = renderToStaticMarkup(<DarDeBajaPersona persona={PERSONA} />);

    expect(html).toContain("Se da de baja a José Armando May Canul del padrón");
    expect(html).toContain("su residencia actual se cierra hoy");
    expect(html).toContain(`name="personaId" value="${PERSONA.id}"`);
    expect(html).toContain("Dar de baja</button>");
    expect(html).toContain("border-senial-error");
  });
});
