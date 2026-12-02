import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { z } from "zod";
import { comoFotoId, fotosDeFlotilla } from "@/modules/flotilla";
import { contextoActual } from "@/shared/auth";
import { datosSegurosDeError } from "@/shared/lib/registroDeError";
import { CABECERA_SUPERFICIE } from "@/shared/tenancy/cabeceras";
import { exigirAyuntamiento } from "@/shared/tenancy/contexto";

type Props = { params: Promise<{ id: string }> };

/**
 * La foto de un viaje o de una carga. El layout del panel no envuelve un
 * Route Handler, asi que la superficie y la sesion se piden aca, mismo
 * criterio que `constancias/[id]/pdf/route.ts`. La foto se lee bajo RLS: una
 * de otro municipio responde 404, igual que una que no existe.
 */
export async function GET(_request: Request, { params }: Props) {
  if ((await headers()).get(CABECERA_SUPERFICIE) !== "ayuntamiento") {
    return notFound();
  }
  await exigirAyuntamiento();
  const contexto = await contextoActual();
  if (!contexto) return new Response(null, { status: 401 });

  const id = z.uuid().safeParse((await params).id);
  if (!id.success) return new Response(null, { status: 404 });

  try {
    const foto = await fotosDeFlotilla.leer(comoFotoId(id.data), contexto);
    if (!foto) return new Response(null, { status: 404 });
    // `as BodyInit`: misma friccion de tipos que la ruta del PDF.
    return new Response(foto.bytes as BodyInit, {
      headers: {
        "Content-Type": foto.tipo,
        // Una foto no cambia (la tabla no admite UPDATE); `private` la deja
        // fuera de cualquier cache compartido.
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error) {
    console.error(
      "[flotilla] no se pudo entregar la foto",
      datosSegurosDeError(error),
    );
    return new Response(null, { status: 500 });
  }
}
