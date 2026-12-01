'use strict';

const { campos } = require('../validation/esquemas');
const { validarCampo } = require('../validation/validador');

/** Teléfono de una persona (tabla TELEFONO). */
class Telefono {
  #id;
  #numero;
  #tipo;
  #activo;
  #usuarioId;

  constructor({ id = null, numero, tipo, activo = true, usuarioId }) {
    this.#id = id;
    this.numero = numero;
    this.tipo = tipo;
    this.activo = activo;
    this.usuarioId = usuarioId;
  }

  static desdeFila(fila) {
    if (!fila) return null;
    return new Telefono({
      id: fila.id,
      numero: fila.numero,
      tipo: fila.tipo,
      activo: fila.activo,
      usuarioId: fila.usuario_id,
    });
  }

  get id() {
    return this.#id;
  }

  get numero() {
    return this.#numero;
  }
  set numero(valor) {
    this.#numero = validarCampo('numero', valor, campos.numeroTelefono());
  }

  get tipo() {
    return this.#tipo;
  }
  set tipo(valor) {
    this.#tipo = validarCampo('tipo', valor, campos.tipoTelefono());
  }

  get activo() {
    return this.#activo;
  }
  set activo(valor) {
    this.#activo = validarCampo('activo', valor, campos.booleanoObligatorio());
  }

  get usuarioId() {
    return this.#usuarioId;
  }
  set usuarioId(valor) {
    this.#usuarioId = validarCampo('usuarioId', valor, campos.id());
  }

  toJSON() {
    return { id: this.#id, numero: this.#numero, tipo: this.#tipo, activo: this.#activo, usuarioId: this.#usuarioId };
  }
}

module.exports = Telefono;
