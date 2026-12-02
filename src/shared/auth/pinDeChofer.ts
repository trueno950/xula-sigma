import { hash } from "@node-rs/argon2";

/** Argon2id; ver la nota del literal en `contrasenia.ts`. */
const ARGON2ID = 2;

/**
 * El PIN del chofer, hasheado como una contrasenia. Vive aca porque argon2
 * solo se importa desde `shared/auth`. No aplica el minimo de doce caracteres
 * de `hashDeClave`: la regla del PIN es de `flotilla` (`validarPin`), y la
 * verificacion es la misma `verificarClave` de las contrasenias.
 */
export const hashDePin = (pin: string): Promise<string> =>
  hash(pin, { algorithm: ARGON2ID });
