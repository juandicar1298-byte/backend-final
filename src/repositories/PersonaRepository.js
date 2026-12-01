'use strict';

const BaseDatos = require('../config/database');
const Persona = require('../domain/Persona');

const COLUMNAS = 'id, nombres, apellidos, fecha_nacimiento, ciudad';

/**
 * PATRÓN REPOSITORY: aísla el SQL de personas (tabla usuario).
 * Los listados y consultas solo ven personas activas (estado = 1).
 */
class PersonaRepository {
  #db = BaseDatos.obtenerInstancia();

  async listarActivas() {
    const { rows } = await this.#db.consultar(
      `SELECT ${COLUMNAS} FROM personal_management.usuario WHERE estado = 1 ORDER BY apellidos, nombres, id`,
    );
    return rows.map(Persona.desdeFila);
  }

  async buscarActivaPorId(id) {
    const { rows } = await this.#db.consultar(
      `SELECT ${COLUMNAS} FROM personal_management.usuario WHERE id = $1 AND estado = 1`,
      [id],
    );
    return Persona.desdeFila(rows[0]);
  }

  async existeActiva(id) {
    const { rowCount } = await this.#db.consultar(
      `SELECT 1 FROM personal_management.usuario WHERE id = $1 AND estado = 1`,
      [id],
    );
    return rowCount === 1;
  }

  /** @param {Persona} persona */
  async crear(persona) {
    const { rows } = await this.#db.consultar(
      `INSERT INTO personal_management.usuario (nombres, apellidos, fecha_nacimiento, ciudad)
       VALUES ($1, $2, $3, $4)
       RETURNING ${COLUMNAS}`,
      [persona.nombres, persona.apellidos, persona.fechaNacimiento, persona.ciudad],
    );
    return Persona.desdeFila(rows[0]);
  }

  /** @param {Persona} persona */
  async actualizar(id, persona) {
    const { rows } = await this.#db.consultar(
      `UPDATE personal_management.usuario
          SET nombres = $2, apellidos = $3, fecha_nacimiento = $4, ciudad = $5, actualizado_en = now()
        WHERE id = $1 AND estado = 1
        RETURNING ${COLUMNAS}`,
      [id, persona.nombres, persona.apellidos, persona.fechaNacimiento, persona.ciudad],
    );
    return Persona.desdeFila(rows[0]);
  }

  /** Borrado lógico: estado = 0. Devuelve true si la persona estaba activa. */
  async desactivar(id) {
    const { rowCount } = await this.#db.consultar(
      `UPDATE personal_management.usuario SET estado = 0, actualizado_en = now() WHERE id = $1 AND estado = 1`,
      [id],
    );
    return rowCount === 1;
  }
}

module.exports = new PersonaRepository();
