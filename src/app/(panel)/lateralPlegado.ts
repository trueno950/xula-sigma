import { cookies } from "next/headers";
import { COOKIE_DEL_LATERAL, VALOR_PLEGADO } from "./lateralPlegado.valores";

/**
 * La preferencia del lateral de escritorio. Vive en una cookie y no en
 * `localStorage` porque la lee el servidor: asi el primer pintado ya sale
 * plegado, sin que el lateral se abra y se cierre al hidratar.
 */
export async function leerLateralPlegado(): Promise<boolean> {
  return (await cookies()).get(COOKIE_DEL_LATERAL)?.value === VALOR_PLEGADO;
}
