'use strict';

const { campos } = require('../validation/esquemas');
const { validarCampo } = require('../validation/validador');

/** Red social del catálogo (tabla RED_SOCIAL). */
class RedSocial {
  #id;
  #nombre;

  constructor({ id = null, nombre }) {
    this.#id = id;
    this.nombre = nombre;
  }

  static desdeFila(fila) {
    return fila ? new RedSocial({ id: fila.id, nombre: fila.nombre }) : null;
  }

  get id() {
    return this.#id;
  }

  get nombre() {
    return this.#nombre;
  }
  set nombre(valor) {
    this.#nombre = validarCampo('nombre', valor, campos.textoObligatorio(45));
  }

  toJSON() {
    return { id: this.#id, nombre: this.#nombre };
  }
}

module.exports = RedSocial;
