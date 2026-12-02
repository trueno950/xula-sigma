import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import {
  AvisosDeFlotilla,
  comoChoferId,
  FormularioDeCorreccionDeChofer,
  FormularioDePinDeChofer,
  gestionDeChoferes,
} from "@/modules/flotilla";
import { contextoActual } from "@/shared/auth";
import { puedeAdministrarFlotilla } from "@/shared/auth/roles";
import { Migaja, PaginaDePanel, PantallaDeMensaje } from "@/shared/ui";
import { avisosDe } from "../../../avisos";

export const metadata: Metadata = { title: "Corregir chofer" };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, unknown>>;
};

export default async function PaginaDeCorreccionDeChofer({
  params,
  searchParams,
}: Props) {
  const contexto = await contextoActual();
  if (!contexto) {
    return <PantallaDeMensaje mensaje="No se pudo determinar su sesión." />;
  }
  if (!puedeAdministrarFlotilla(contexto.usuario.rol)) {
    return (
      <PantallaDeMensaje mensaje="Su rol no tiene permiso para corregir choferes." />
    );
  }

  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  // Otro municipio no se lee bajo RLS; un chofer de baja ya no se corrige.
  const chofer = await gestionDeChoferes.porId(comoChoferId(id.data), contexto);
  if (!chofer || chofer.bajaEn) notFound();
  const { error } = avisosDe(await searchParams);

  return (
    <PaginaDePanel
      titulo="Corregir chofer"
      ancho="formulario"
      migaja={
        <Migaja
          etiqueta="Ruta"
          pasos={[
            { etiqueta: "Choferes", href: "/flotilla/choferes" },
            { etiqueta: chofer.nombre },
          ]}
        />
      }
    >
      <AvisosDeFlotilla error={error} />
      <FormularioDeCorreccionDeChofer chofer={chofer} />
      <FormularioDePinDeChofer chofer={chofer} />
    </PaginaDePanel>
  );
}
