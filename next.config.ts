import type { NextConfig } from "next";

/**
 * El limite de cuerpo de una Server Action, que aplica a todas. Es el mismo
 * techo con el que el proxy ya guarda en memoria el cuerpo de cualquier
 * peticion (`proxyClientMaxBodySize`, 10 MB por defecto en 16.3.1), asi que
 * subirlo no agrega memoria por peticion. Lo pide la foto del odometro de
 * `flotilla`, que sin JavaScript viaja sin reducir (hasta 8 MB); con 2 MB, una
 * foto de celular nunca llegaba a la accion y el framework respondia su
 * propio error en ingles. El escudo sigue rechazando por su cuenta lo que
 * pase de 1 MiB.
 */
const LIMITE_DE_CUERPO_DE_ACCIONES = "10mb";

/**
 * Sin `optimizePackageImports`, el barrel de `@phosphor-icons/react` —miles
 * de iconos en un solo punto de entrada— hace lentísima la compilación en
 * desarrollo. `docs/06-frontend.md` sección 7 lo exige desde antes de que
 * este archivo existiera.
 */
const configuracion: NextConfig = {
  experimental: {
    serverActions: { bodySizeLimit: LIMITE_DE_CUERPO_DE_ACCIONES },
    optimizePackageImports: [
      "@phosphor-icons/react",
      "@phosphor-icons/react/ssr",
    ],
  },
};

export default configuracion;
