import type { Metadata } from "next";
import {
  AvisosDeFlotilla,
  consultasDeViajes,
  PestanasDeFlotilla,
  ViajesEnCamino,
} from "@/modules/flotilla";
import { contextoActual } from "@/shared/auth";
import { puedeEscribir } from "@/shared/auth/roles";
import { EnlaceDeAccion, PaginaDePanel, PantallaDeMensaje } from "@/shared/ui";
import { avisosDe } from "./avisos";

export const metadata: Metadata = { title: "Flotilla" };

type Props = { searchParams: Promise<Record<string, unknown>> };

export default async function PaginaDeFlotilla({ searchParams }: Props) {
  const contexto = await contextoActual();
  if (!contexto) {
    return <PantallaDeMensaje mensaje="No se pudo determinar su sesión." />;
  }

  const [enCamino, avisos] = await Promise.all([
    consultasDeViajes.abiertos(contexto),
    searchParams.then(avisosDe),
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
      <AvisosDeFlotilla {...avisos} />
      <h2 className="text-[1.25rem] font-semibold leading-[1.3] text-caliza-tinta">
        En camino
      </h2>
      {enCamino.length === 0 ? (
        <p className="text-[15px] text-caliza-apagada">
          Ninguna unidad está fuera ahora.
        </p>
      ) : (
        <ViajesEnCamino viajes={enCamino} puedeRegistrar={captura} />
      )}
    </PaginaDePanel>
  );
}
