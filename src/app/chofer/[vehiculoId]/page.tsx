import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import {
  AvisosDeFlotilla,
  capturaDeChofer,
  comoVehiculoId,
  PantallaDeChofer,
} from "@/modules/flotilla";
import {
  exigirAyuntamiento,
  superficieActual,
} from "@/shared/tenancy/contexto";

export const metadata: Metadata = {
  title: "Captura del chofer",
  robots: { index: false, follow: false },
};

type Props = {
  params: Promise<{ vehiculoId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const unico = (valor: string | string[] | undefined) =>
  typeof valor === "string" ? valor : undefined;

/**
 * La pantalla que abre el QR pegado en la unidad (S5 de `captura-de-chofer`).
 * Sin sesion: el municipio sale del subdominio y el chofer se identifica con
 * su nombre y su PIN en cada captura. Mismo orden de guardas que
 * `validar/[folio]/page.tsx`. Una unidad de otro municipio, de baja o
 * inexistente responde 404 (regla 8).
 */
export default async function PaginaDeCapturaDeChofer({
  params,
  searchParams,
}: Props) {
  if ((await superficieActual()) !== "ayuntamiento") notFound();
  const { id: ayuntamientoId } = await exigirAyuntamiento();

  const id = z.uuid().safeParse((await params).vehiculoId);
  if (!id.success) notFound();
  const pantalla = await capturaDeChofer.pantalla(
    ayuntamientoId,
    comoVehiculoId(id.data),
  );
  if (!pantalla) notFound();
  const avisos = await searchParams;

  return (
    <main className="mx-auto flex min-h-dvh max-w-[30rem] flex-col gap-6 bg-caliza-fondo px-4 py-6">
      <AvisosDeFlotilla error={unico(avisos.error)} ok={unico(avisos.ok)} />
      <PantallaDeChofer {...pantalla} />
    </main>
  );
}
