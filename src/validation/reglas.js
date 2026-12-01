'use strict';

/**
 * PATRÓN CHAIN OF RESPONSIBILITY
 * ------------------------------
 * Cada regla de validación es un eslabón. Si la regla falla, la cadena se
 * corta y devuelve el mensaje de error; si pasa, delega en la siguiente.
 * Una regla también puede transformar el valor (p. ej. recortar espacios o
 * pasar a minúsculas) o detener la cadena sin error (campo opcional ausente).
 *
 * Así cada campo se valida con una cadena armada a la medida:
 *   cadena(requerido(), texto(), recortar(), longitudMaxima(60))
 */

const DETENER = Symbol('detener');

class Regla {
  #siguiente = null;

  setSiguiente(regla) {
    this.#siguiente = regla;
    return regla;
  }

  /** @param {{campo: string, valor: any}} contexto */
  manejar(contexto) {
    const resultado = this.procesar(contexto);
    if (resultado === DETENER) return null;
    if (typeof resultado === 'string') return resultado;
    return this.#siguiente ? this.#siguiente.manejar(contexto) : null;
  }

  // Cada subclase implementa su verificación.
  // Devuelve: undefined (continuar), string (error) o DETENER.
  procesar() {
    throw new Error('procesar() debe implementarse en la subclase');
  }
}

/** Regla construida a partir de una función, para no crear una clase por cada regla. */
class ReglaFuncion extends Regla {
  #fn;
  constructor(fn) {
    super();
    this.#fn = fn;
  }
  procesar(contexto) {
    return this.#fn(contexto);
  }
}

const regla = (fn) => new ReglaFuncion(fn);
const vacio = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');

// ---------- Reglas de presencia ----------
const requerido = () =>
  regla(({ valor }) => (vacio(valor) ? 'Es obligatorio' : undefined));

const opcional = () =>
  regla(({ valor }) => (valor === undefined || valor === null ? DETENER : undefined));

// ---------- Reglas de tipo y transformación ----------
const texto = () =>
  regla(({ valor }) => (typeof valor !== 'string' ? 'Debe ser un texto' : undefined));

const recortar = () =>
  regla((ctx) => {
    ctx.valor = ctx.valor.trim();
    return ctx.valor === '' ? 'No puede estar vacío' : undefined;
  });

const minusculas = () =>
  regla((ctx) => {
    ctx.valor = ctx.valor.toLowerCase();
  });

const longitudMaxima = (max) =>
  regla(({ valor }) => (valor.length > max ? `No puede superar ${max} caracteres` : undefined));

const longitudMinima = (min) =>
  regla(({ valor }) => (valor.length < min ? `Debe tener al menos ${min} caracteres` : undefined));

const patron = (expresion, mensaje) =>
  regla(({ valor }) => (expresion.test(valor) ? undefined : mensaje));

const entero = () =>
  regla((ctx) => {
    const v = typeof ctx.valor === 'string' ? ctx.valor.trim() : ctx.valor;
    if (typeof v === 'number' ? !Number.isInteger(v) : !/^\d+$/.test(String(v))) {
      return 'Debe ser un número entero';
    }
    ctx.valor = Number(v);
    if (!Number.isSafeInteger(ctx.valor)) return 'Número fuera de rango';
    return undefined;
  });

const positivo = () =>
  regla(({ valor }) => (valor <= 0 ? 'Debe ser un entero positivo' : undefined));

// ---------- Reglas de dominio ----------
const RE_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const correo = () => patron(RE_CORREO, 'Debe ser un correo válido');

const contrasenaSegura = () =>
  regla(({ valor }) => {
    if (valor.length < 8) return 'Debe tener al menos 8 caracteres';
    if (!/[A-Z]/.test(valor)) return 'Debe incluir al menos una letra mayúscula';
    if (!/[a-z]/.test(valor)) return 'Debe incluir al menos una letra minúscula';
    if (!/\d/.test(valor)) return 'Debe incluir al menos un número';
    return undefined;
  });

/** Construye la cadena enlazando las reglas en orden y devuelve el primer eslabón. */
function cadena(...reglas) {
  reglas.reduce((anterior, actual) => anterior.setSiguiente(actual));
  return reglas[0];
}

module.exports = {
  Regla,
  DETENER,
  cadena,
  requerido,
  opcional,
  texto,
  recortar,
  minusculas,
  longitudMaxima,
  longitudMinima,
  patron,
  entero,
  positivo,
  correo,
  contrasenaSegura,
};
