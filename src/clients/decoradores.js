'use strict';

/**
 * PATRÓN DECORATOR
 * ----------------
 * Cada decorador envuelve a un cliente de gestión que tiene el mismo método
 * obtenerPersonas(token, opciones) y le agrega un comportamiento sin
 * modificar la clase original:
 *   - ConTiempoLimite: corta la llamada si tarda demasiado.
 *   - ConReintentos:   reintenta si gestión está caída o despertando (Render).
 *   - ConRegistroDeTiempos: registra cuánto tardó cada llamada.
 * Se combinan como capas:
 *   new ConRegistroDeTiempos(new ConReintentos(new ConTiempoLimite(cliente, ms), {...}))
 */

class DecoradorClienteGestion {
  #cliente;

  constructor(cliente) {
    this.#cliente = cliente;
  }

  obtenerPersonas(token, opciones = {}) {
    return this.#cliente.obtenerPersonas(token, opciones);
  }
}

class ConTiempoLimite extends DecoradorClienteGestion {
  #milisegundos;

  constructor(cliente, milisegundos) {
    super(cliente);
    this.#milisegundos = milisegundos;
  }

  obtenerPersonas(token, opciones = {}) {
    return super.obtenerPersonas(token, { ...opciones, signal: AbortSignal.timeout(this.#milisegundos) });
  }
}

const esperar = (ms) => new Promise((resolver) => setTimeout(resolver, ms));

class ConReintentos extends DecoradorClienteGestion {
  #intentos;
  #esperaMs;

  constructor(cliente, { intentos = 2, esperaMs = 3000 } = {}) {
    super(cliente);
    this.#intentos = intentos;
    this.#esperaMs = esperaMs;
  }

  async obtenerPersonas(token, opciones = {}) {
    for (let intento = 1; ; intento += 1) {
      try {
        return await super.obtenerPersonas(token, opciones);
      } catch (err) {
        if (!err.reintentable || intento >= this.#intentos) throw err;
        console.warn(`[Gestión] Intento ${intento} falló (${err.message}). Reintentando en ${this.#esperaMs} ms...`);
        await esperar(this.#esperaMs * intento);
      }
    }
  }
}

class ConRegistroDeTiempos extends DecoradorClienteGestion {
  async obtenerPersonas(token, opciones = {}) {
    const inicio = Date.now();
    try {
      const personas = await super.obtenerPersonas(token, opciones);
      console.log(`[Gestión] ${personas.length} personas recibidas en ${Date.now() - inicio} ms`);
      return personas;
    } catch (err) {
      console.warn(`[Gestión] Falló tras ${Date.now() - inicio} ms: ${err.message}`);
      throw err;
    }
  }
}

module.exports = { DecoradorClienteGestion, ConTiempoLimite, ConReintentos, ConRegistroDeTiempos };
