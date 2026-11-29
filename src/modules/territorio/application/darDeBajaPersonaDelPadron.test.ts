import { describe, expect, it, vi } from "vitest";
import type { ContextoActual } from "@/shared/auth/contexto";
import { NoAutorizadoError } from "@/shared/lib/errores";

const withTenantMock = vi.hoisted(() => vi.fn());
vi.mock("@/shared/tenancy/withTenant", () => ({ withTenant: withTenantMock }));

const { crearDarDeBajaPersonaDelPadron } = await import(
  "./darDeBajaPersonaDelPadron"
);

const consulta = {
  ayuntamientoId: "motul",
  usuario: { id: "usuario-1", rol: "CONSULTA" },
  origen: "web",
} as ContextoActual;

describe("darDeBajaPersonaDelPadron", () => {
  it("sin permiso de escritura no abre la transaccion ni toca al padron", async () => {
    const padron = { darDeBaja: vi.fn() };
    const residencias = { cerrarAbiertas: vi.fn() };
    const darDeBaja = crearDarDeBajaPersonaDelPadron({ residencias, padron });

    await expect(darDeBaja("persona-1", consulta)).rejects.toBeInstanceOf(
      NoAutorizadoError,
    );
    expect(withTenantMock).not.toHaveBeenCalled();
    expect(padron.darDeBaja).not.toHaveBeenCalled();
  });
});
