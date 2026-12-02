import { describe, expect, it } from "vitest";
import { PinInvalidoError, validarPin } from "./pin";

const motivoDe = (pin: string) => {
  try {
    validarPin(pin);
    return null;
  } catch (error) {
    return error instanceof PinInvalidoError ? error.motivo : error;
  }
};

describe("PIN del chofer", () => {
  it("acepta cuatro digitos y los devuelve sin espacios alrededor", () => {
    expect(validarPin(" 4815 ")).toBe("4815");
  });

  it.each(["481", "48155", "48a5", "", "４８１５"])(
    "%s no es un PIN de cuatro digitos",
    (pin) => {
      expect(motivoDe(pin)).toBe("FORMATO");
    },
  );

  it.each(["0000", "7777", "1234", "6789", "4321", "9876", "0123"])(
    "%s es demasiado facil de adivinar",
    (pin) => {
      expect(motivoDe(pin)).toBe("TRIVIAL");
    },
  );

  it("un PIN con digitos repetidos que no es serie se acepta", () => {
    expect(motivoDe("1123")).toBeNull();
  });
});
