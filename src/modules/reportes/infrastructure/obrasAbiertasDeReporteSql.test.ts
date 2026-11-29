import { describe, expect, it } from "vitest";
import { ESTADOS_DE_INTERVENCION, esTerminal } from "@/modules/intervenciones";
import { ESTADOS_ABIERTOS_DE_OBRA } from "./obrasAbiertasDeReporteSql";

/**
 * El conteo del servidor (S3 de `reportes-y-obras-coherentes`) y la pantalla
 * (`hayObrasAbiertas`, S5) tienen que llamar «abierta» a la misma obra. El SQL
 * no puede importar el dominio de `intervenciones` -cerraria un ciclo-, asi
 * que este test es el que los cruza: un estado nuevo no terminal que falte en
 * la lista falla aca, no en produccion.
 */
describe("ESTADOS_ABIERTOS_DE_OBRA", () => {
  it("son exactamente los estados no terminales de intervenciones", () => {
    expect([...ESTADOS_ABIERTOS_DE_OBRA].sort()).toEqual(
      ESTADOS_DE_INTERVENCION.filter((estado) => !esTerminal(estado)).sort(),
    );
  });
});
