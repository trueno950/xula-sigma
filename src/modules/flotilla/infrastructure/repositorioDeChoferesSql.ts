import { and, asc, eq, isNull, sql } from "drizzle-orm";
import type { RepositorioDeChoferes } from "../application/puertos";
import { choferes } from "./esquema";

const columnas = {
  id: choferes.id,
  nombre: choferes.nombre,
  licenciaVence: choferes.licenciaVence,
  bajaEn: choferes.bajaEn,
  tienePin: sql<boolean>`${choferes.pinHash} IS NOT NULL`,
};

export const repositorioDeChoferesSql: RepositorioDeChoferes = {
  async crear(tx, datos) {
    const [fila] = await tx
      .insert(choferes)
      .values(datos)
      .returning({ id: choferes.id });
    if (!fila) throw new Error("El alta del chofer no devolvio su id.");
    return fila.id;
  },

  async darDeBaja(tx, id) {
    const filas = await tx
      .update(choferes)
      .set({ bajaEn: new Date() })
      .where(and(eq(choferes.id, id), isNull(choferes.bajaEn)))
      .returning({ id: choferes.id });
    return filas.length > 0;
  },

  async corregir(tx, id, datos) {
    const filas = await tx
      .update(choferes)
      .set(datos)
      .where(and(eq(choferes.id, id), isNull(choferes.bajaEn)))
      .returning({ id: choferes.id });
    return filas.length > 0;
  },

  async asignarPin(tx, id, digest) {
    const filas = await tx
      .update(choferes)
      .set({ pinHash: digest, pinAsignadoEn: new Date() })
      .where(and(eq(choferes.id, id), isNull(choferes.bajaEn)))
      .returning({ id: choferes.id });
    return filas.length > 0;
  },

  async porId(tx, id) {
    const [fila] = await tx
      .select(columnas)
      .from(choferes)
      .where(eq(choferes.id, id));
    return fila ?? null;
  },

  listar(tx) {
    return tx
      .select(columnas)
      .from(choferes)
      .orderBy(sql`${choferes.bajaEn} IS NOT NULL`, asc(choferes.nombre));
  },
};
