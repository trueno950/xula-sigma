import { and, desc, eq, isNotNull, isNull, type SQL, sql } from "drizzle-orm";
import type {
  FiltrosDeViajes,
  LectorDeViajes,
} from "../application/puertosDeLectura";
import { columnasDeVehiculo } from "./columnasDeVehiculo";
import { choferes, vehiculos, viajes } from "./esquema";
import { fotosDeLaFila } from "./fotosDeLaFila";

const columnas = {
  id: viajes.id,
  vehiculoId: viajes.vehiculoId,
  numeroEconomico: vehiculos.numeroEconomico,
  descripcion: vehiculos.descripcion,
  chofer: choferes.nombre,
  motivo: viajes.motivo,
  destino: viajes.destino,
  saleEn: viajes.saleEn,
  kmSalida: viajes.kmSalida,
  regresaEn: viajes.regresaEn,
  kmLlegada: viajes.kmLlegada,
  fotos: fotosDeLaFila("viaje_id", viajes.id),
  capturadoPorChofer: sql<boolean>`num_nonnulls(${viajes.registradoPorChoferId}, ${viajes.regresoPorChoferId}) > 0`,
};

/** El dia civil de la salida: el servidor corre en UTC. */
const diaDeSalida = sql`(${viajes.saleEn} AT TIME ZONE 'America/Merida')::date`;

const condiciones = (filtros: FiltrosDeViajes): SQL[] => [
  ...(filtros.vehiculoId ? [eq(viajes.vehiculoId, filtros.vehiculoId)] : []),
  ...(filtros.choferId ? [eq(viajes.choferId, filtros.choferId)] : []),
  ...(filtros.estado === "abiertos" ? [isNull(viajes.regresaEn)] : []),
  ...(filtros.estado === "cerrados" ? [isNotNull(viajes.regresaEn)] : []),
  ...(filtros.desde ? [sql`${diaDeSalida} >= ${filtros.desde}::date`] : []),
  ...(filtros.hasta ? [sql`${diaDeSalida} <= ${filtros.hasta}::date`] : []),
];

const consulta = (tx: Parameters<LectorDeViajes["abiertos"]>[0]) =>
  tx
    .select(columnas)
    .from(viajes)
    .innerJoin(vehiculos, eq(vehiculos.id, viajes.vehiculoId))
    .innerJoin(choferes, eq(choferes.id, viajes.choferId));

export const lectorDeViajesSql: LectorDeViajes = {
  abiertos(tx) {
    return consulta(tx)
      .where(isNull(viajes.regresaEn))
      .orderBy(desc(viajes.saleEn));
  },

  async porId(tx, id) {
    const [fila] = await consulta(tx).where(eq(viajes.id, id));
    return fila ?? null;
  },

  listar(tx, { filtros, limite }) {
    return consulta(tx)
      .where(and(...condiciones(filtros)))
      .orderBy(desc(viajes.saleEn))
      .limit(limite);
  },

  async vehiculo(tx, id) {
    const [fila] = await tx
      .select(columnasDeVehiculo)
      .from(vehiculos)
      .where(eq(vehiculos.id, id));
    return fila ?? null;
  },

  async kmDelMes(tx, id) {
    // Un viaje cuenta en el mes en que salio, aunque regrese en el siguiente.
    const [fila] = await tx
      .select({
        km: sql<number>`COALESCE(sum(${viajes.kmLlegada} - ${viajes.kmSalida}), 0)`.mapWith(
          Number,
        ),
      })
      .from(viajes)
      .where(
        and(
          eq(viajes.vehiculoId, id),
          isNotNull(viajes.regresaEn),
          sql`date_trunc('month', ${diaDeSalida}) = date_trunc('month', (now() AT TIME ZONE 'America/Merida')::date)`,
        ),
      );
    return fila?.km ?? 0;
  },
};
