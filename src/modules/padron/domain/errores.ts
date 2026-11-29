/**
 * La persona ya esta dada de baja y la operacion pedida no se hace sobre una
 * baja: darla de baja otra vez, fusionarla, mudarla o emitirle algo
 * (`persona-de-baja-coherente`).
 */
export class PersonaDadaDeBajaError extends Error {
  constructor(mensaje = "Esta persona ya está dada de baja del padrón.") {
    super(mensaje);
    this.name = "PersonaDadaDeBajaError";
  }
}

/**
 * S4 de `persona-de-baja-coherente`: dos personas con CURP distintas no son la
 * misma, y la fusion no elige cual conservar.
 */
export class CurpsDistintasError extends Error {
  constructor(
    mensaje = "No se pueden fusionar: las dos personas tienen CURP distintas.",
  ) {
    super(mensaje);
    this.name = "CurpsDistintasError";
  }
}
