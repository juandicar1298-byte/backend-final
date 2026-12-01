'use strict';

const { cadena, requerido, texto, recortar, minusculas, longitudMaxima, correo } = require('../validation/reglas');
const { validarCampo } = require('../validation/validador');

const REGLAS = {
  correo: () => cadena(requerido(), texto(), recortar(), minusculas(), longitudMaxima(254), correo()),
  nombre: () => cadena(requerido(), texto(), recortar(), longitudMaxima(100)),
};

/**
 * Cuenta de acceso (login). Campos privados con getters/setters que validan.
 * El hash de la contraseña nunca sale en toJSON().
 */
class Cuenta {
  #id;
  #correo;
  #nombre;
  #passwordHash;
  #verificada;
  #creadaEn;
  #proveedores;

  constructor({ id = null, correo, nombre, passwordHash = null, verificada = false, creadaEn = null, proveedores = [] }) {
    this.#id = id;
    this.correo = correo;
    this.nombre = nombre;
    this.#passwordHash = passwordHash;
    this.#verificada = Boolean(verificada);
    this.#creadaEn = creadaEn;
    this.#proveedores = [...proveedores];
  }

  static desdeFila(fila) {
    if (!fila) return null;
    return new Cuenta({
      id: fila.id,
      correo: fila.correo,
      nombre: fila.nombre,
      passwordHash: fila.password_hash,
      verificada: fila.verificada,
      creadaEn: fila.creada_en,
      proveedores: (fila.proveedores || []).filter(Boolean),
    });
  }

  get id() {
    return this.#id;
  }

  get correo() {
    return this.#correo;
  }

  set correo(valor) {
    this.#correo = validarCampo('correo', valor, REGLAS.correo());
  }

  get nombre() {
    return this.#nombre;
  }

  set nombre(valor) {
    this.#nombre = validarCampo('nombre', valor, REGLAS.nombre());
  }

  /** Solo para la capa de servicio (comparar contraseñas). */
  get passwordHash() {
    return this.#passwordHash;
  }

  get verificada() {
    return this.#verificada;
  }

  get proveedores() {
    return [...this.#proveedores];
  }

  tieneContrasena() {
    return Boolean(this.#passwordHash);
  }

  /** Datos que sí se pueden mostrar al cliente. */
  aPerfilPublico() {
    return {
      id: this.#id,
      correo: this.#correo,
      nombre: this.#nombre,
      verificada: this.#verificada,
      tieneContrasena: this.tieneContrasena(),
      proveedores: this.proveedores,
      creadaEn: this.#creadaEn,
    };
  }

  toJSON() {
    return this.aPerfilPublico();
  }
}

module.exports = Cuenta;
