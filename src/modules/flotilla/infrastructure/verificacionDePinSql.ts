import { and, eq, isNull } from "drizzle-orm";
import { verificarClave } from "@/shared/auth/contrasenia";
import { limitarFallos } from "@/shared/auth/limitarRitmo";
import { withTenant } from "@/shared/tenancy/withTenant";
import type { VerificacionDePin } from "../application/puertosDeCapturaDeChofer";
import { choferes } from "./esquema";

/**
 * Cinco fallos por chofer y veinte por IP cada quince minutos (`LIMITES` de
 * `shared/auth/ritmo.ts`). Un chofer de baja, sin PIN o de otro municipio
 * cuenta como fallo: no hay forma de distinguirlo desde afuera.
 */
export const verificarPinDeChofer: VerificacionDePin = (
  ayuntamientoId,
  { choferId, pin, ip },
) =>
  limitarFallos(
    ayuntamientoId,
    [
      { tipo: "chofer", valor: choferId },
      { tipo: "ip", valor: ip },
    ],
    async () => {
      const [fila] = await withTenant(ayuntamientoId, (tx) =>
        tx
          .select({ pinHash: choferes.pinHash })
          .from(choferes)
          .where(and(eq(choferes.id, choferId), isNull(choferes.bajaEn))),
      );
      return fila?.pinHash ? verificarClave(fila.pinHash, pin) : false;
    },
  );
