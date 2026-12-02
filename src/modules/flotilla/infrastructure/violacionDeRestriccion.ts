/**
 * Segunda copia de `territorio/infrastructure/violacionDeRestriccion.ts`: un
 * modulo no importa de otro (antipatron 8), y la regla de `AGENTS.md` es
 * aguantar la segunda copia antes de mover la funcion a `shared`. La cadena
 * de `cause` la explica `shared/lib/registroDeError.ts`.
 */
export const violaRestriccionUnica = (
  error: unknown,
  restriccion: string,
): boolean => {
  let actual: unknown = error;
  const vistos = new Set<unknown>();

  while (actual && typeof actual === "object" && !vistos.has(actual)) {
    vistos.add(actual);
    const campos = actual as Record<string, unknown>;
    if (campos.code === "23505" && campos.constraint_name === restriccion) {
      return true;
    }
    actual = campos.cause;
  }

  return false;
};
