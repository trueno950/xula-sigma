import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import {
  AvisosDeFlotilla,
  comoViajeId,
  consultasDeViajes,
  FormularioDeRegreso,
} from "@/modules/flotilla";
import { contextoActual } from "@/shared/auth";
import { puedeEscribir } from "@/shared/auth/roles";
import { Migaja, PaginaDePanel, PantallaDeMensaje } from "@/shared/ui";
import { avisosDe } from "../../../avisos";

export const metadata: Metadata = { title: "Registrar regreso" };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, unknown>>;
};

export default async function PaginaDeRegreso({ params, searchParams }: Props) {
  const contexto = await contextoActual();
  if (!contexto) {
    return <PantallaDeMensaje mensaje="No se pudo determinar su sesión." />;
  }
  if (!puedeEscribir(contexto.usuario.rol)) {
    return (
      <PantallaDeMensaje mensaje="Su rol no tiene permiso para registrar viajes." />
    );
  }

  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  // Un viaje de otro municipio no se lee bajo RLS: responde 404 (regla 8).
  const viaje = await consultasDeViajes.porId(comoViajeId(id.data), contexto);
  if (!viaje) notFound();
  const { error } = avisosDe(await searchParams);

  return (
    <PaginaDePanel
      titulo="Registrar regreso"
      ancho="formulario"
      migaja={
        <Migaja
          etiqueta="Ruta"
          pasos={[
            { etiqueta: "Flotilla", href: "/flotilla" },
            { etiqueta: "Registrar regreso" },
          ]}
        />
      }
    >
      <AvisosDeFlotilla error={error} />
      {viaje.regresaEn ? (
        <p className="text-[15px] text-caliza-apagada">
          Este viaje ya tiene registrado su regreso.
        </p>
      ) : (
        <FormularioDeRegreso viaje={viaje} />
      )}
    </PaginaDePanel>
  );
}
