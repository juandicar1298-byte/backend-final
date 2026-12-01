'use strict';

const { campos } = require('../validation/esquemas');
const { validarCampo } = require('../validation/validador');

/** Fecha de hoy en Colombia como 'AAAA-MM-DD'. */
const hoyEnColombia = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());

/**
 * Persona (tabla USUARIO). Campos privados (#) y setters que validan.
 * La edad no se guarda ni se recibe del cliente: se calcula aquí.
 * El estado (borrado lógico) solo lo cambia el servicio.
 */
class Persona {
  #id;
  #nombres;
  #apellidos;
  #fechaNacimiento;
  #ciudad;
  #telefonos = [];
  #perfilesSociales = [];

  constructor({ id = null, nombres, apellidos, fechaNacimiento, ciudad }) {
    this.#id = id;
    this.nombres = nombres;
    this.apellidos = apellidos;
    this.fechaNacimiento = fechaNacimiento;
    this.ciudad = ciudad;
  }

  static desdeFila(fila) {
    if (!fila) return null;
    return new Persona({
      id: fila.id,
      nombres: fila.nombres,
      apellidos: fila.apellidos,
      fechaNacimiento: fila.fecha_nacimiento,
      ciudad: fila.ciudad,
    });
  }

  get id() {
    return this.#id;
  }

  get nombres() {
    return this.#nombres;
  }
  set nombres(valor) {
    this.#nombres = validarCampo('nombres', valor, campos.textoObligatorio(60));
  }

  get apellidos() {
    return this.#apellidos;
  }
  set apellidos(valor) {
    this.#apellidos = validarCampo('apellidos', valor, campos.textoObligatorio(60));
  }

  get fechaNacimiento() {
    return this.#fechaNacimiento;
  }
  set fechaNacimiento(valor) {
    this.#fechaNacimiento = validarCampo('fechaNacimiento', valor, campos.fechaNacimiento());
  }

  get ciudad() {
    return this.#ciudad;
  }
  set ciudad(valor) {
    this.#ciudad = validarCampo('ciudad', valor, campos.textoObligatorio(60));
  }

  get nombreCompleto() {
    return `${this.#nombres} ${this.#apellidos}`;
  }

  /** Edad en años cumplidos, calculada en el servidor. */
  get edad() {
    const [a, m, d] = this.#fechaNacimiento.split('-').map(Number);
    const [ha, hm, hd] = hoyEnColombia().split('-').map(Number);
    let edad = ha - a;
    if (hm < m || (hm === m && hd < d)) edad -= 1;
    return edad;
  }

  get telefonos() {
    return [...this.#telefonos];
  }
  asignarTelefonos(telefonos) {
    this.#telefonos = [...telefonos];
  }

  get perfilesSociales() {
    return [...this.#perfilesSociales];
  }
  asignarPerfilesSociales(perfiles) {
    this.#perfilesSociales = [...perfiles];
  }

  toJSON() {
    return {
      id: this.#id,
      nombres: this.#nombres,
      apellidos: this.#apellidos,
      nombreCompleto: this.nombreCompleto,
      fechaNacimiento: this.#fechaNacimiento,
      edad: this.edad,
      ciudad: this.#ciudad,
      telefonos: this.#telefonos,
      perfilesSociales: this.#perfilesSociales,
    };
  }
}

module.exports = Persona;
