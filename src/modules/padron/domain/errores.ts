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
