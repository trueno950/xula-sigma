import { describe, expect, it } from "vitest";
import { verificarClave } from "./contrasenia";
import { hashDePin } from "./pinDeChofer";

describe("hash del PIN del chofer", () => {
  it("es argon2id y verifica solo con el mismo PIN", async () => {
    const digest = await hashDePin("4815");

    expect(digest.startsWith("$argon2id$")).toBe(true);
    expect(await verificarClave(digest, "4815")).toBe(true);
    expect(await verificarClave(digest, "4816")).toBe(false);
  });
});
