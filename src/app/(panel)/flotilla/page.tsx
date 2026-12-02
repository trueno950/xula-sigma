import type { Metadata } from "next";
import {
  AvisosDeFlotilla,
  consultasDeViajes,
  FiltrosDeViajes,
  gestionDeChoferes,
  gestionDeVehiculos,
  HistorialDeViajes,
  LIMITE_DE_HISTORIAL,
  PestanasDeFlotilla,
  ViajesEnCamino,
} from "@/modules/flotilla";
import { contextoActual } from "@/shared/auth";
import { puedeEscribir } from "@/shared/auth/roles";
import { EnlaceDeAccion, PaginaDePanel, PantallaDeMensaje } from "@/shared/ui";
import { avisosDe } from "./avisos";
import { filtrosDeViajesDe } from "./parametros";

export const metadata: Metadata = { title: "Flotilla" };

type Props = { searchParams: Promise<Record<string, unknown>> };

const TITULO_DE_SECCION =
  "text-[1.25rem] font-semibold leading-[1.3] text-caliza-tinta";

export default async function PaginaDeFlotilla({ searchParams }: Props) {
  const contexto = await contextoActual();
  if (!contexto) {
    return <PantallaDeMensaje mensaje="No se pudo determinar su sesión." />;
  }

  const parametros = await searchParams;
  const filtros = filtrosDeViajesDe(parametros);
  const [enCamino, historial, vehiculos, choferes] = await Promise.all([
    consultasDeViajes.abiertos(contexto),
    consultasDeViajes.listar(filtros, contexto),
    gestionDeVehiculos.listar(contexto),
    gestionDeChoferes.listar(contexto),
  ]);
  const captura = puedeEscribir(contexto.usuario.rol);

  return (
    <PaginaDePanel
      titulo="Flotilla"
      descripcion="Las unidades del ayuntamiento, quién las maneja y a dónde salen."
      accion={
        captura ? (
          <EnlaceDeAccion href="/flotilla/salida" variante="primaria">
            Registrar salida
          </EnlaceDeAccion>
        ) : undefined
      }
    >
      <PestanasDeFlotilla actual="viajes" />
      <AvisosDeFlotilla {...avisosDe(parametros)} />
      <section className="flex flex-col gap-3">
        <h2 className={TITULO_DE_SECCION}>En camino</h2>
        {enCamino.length === 0 ? (
          <p className="text-[15px] text-caliza-apagada">
            Ninguna unidad está fuera ahora.
          </p>
        ) : (
          <ViajesEnCamino viajes={enCamino} puedeRegistrar={captura} />
        )}
      </section>
      <section className="flex flex-col gap-3">
        <h2 className={TITULO_DE_SECCION}>Historial</h2>
        <FiltrosDeViajes
          filtros={filtros}
          vehiculos={vehiculos}
          choferes={choferes}
        />
        {historial.length === 0 ? (
          <p className="text-[15px] text-caliza-apagada">
            No hay viajes con esos filtros.
          </p>
        ) : (
          <>
            <HistorialDeViajes viajes={historial} />
            {historial.length === LIMITE_DE_HISTORIAL ? (
              <p className="text-[13px] text-caliza-apagada">
                Se muestran los {LIMITE_DE_HISTORIAL} más recientes. Acote con
                los filtros para ver más atrás.
              </p>
            ) : null}
          </>
        )}
      </section>
    </PaginaDePanel>
  );
}
