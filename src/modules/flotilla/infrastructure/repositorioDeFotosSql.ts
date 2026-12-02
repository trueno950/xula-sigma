import { eq } from "drizzle-orm";
import type { RepositorioDeFotos } from "../application/puertosDeFotos";
import { fotosDeFlotilla } from "./esquema";

export const repositorioDeFotosSql: RepositorioDeFotos = {
  async insertar(tx, foto) {
    await tx.insert(fotosDeFlotilla).values(foto);
  },

  async porId(tx, id) {
    const [foto] = await tx
      .select({ clave: fotosDeFlotilla.clave, tipo: fotosDeFlotilla.tipo })
      .from(fotosDeFlotilla)
      .where(eq(fotosDeFlotilla.id, id));
    return foto ?? null;
  },
};
