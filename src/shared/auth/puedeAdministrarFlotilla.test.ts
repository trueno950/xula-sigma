import { describe, expect, it } from "vitest";
import { puedeAdministrarFlotilla, ROLES } from "./roles";

describe("puedeAdministrarFlotilla", () => {
  it("solo ADMIN_MUNICIPAL da de alta y de baja vehiculos y choferes", () => {
    for (const rol of ROLES) {
      expect(puedeAdministrarFlotilla(rol)).toBe(rol === "ADMIN_MUNICIPAL");
    }
  });
});
