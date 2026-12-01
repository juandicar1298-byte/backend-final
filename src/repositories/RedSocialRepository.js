'use strict';

const BaseDatos = require('../config/database');
const RedSocial = require('../domain/RedSocial');

/** PATRÓN REPOSITORY: SQL del catálogo de redes sociales. */
class RedSocialRepository {
  #db = BaseDatos.obtenerInstancia();

  async listar() {
    const { rows } = await this.#db.consultar(`SELECT id, nombre FROM personal_management.red_social ORDER BY nombre`);
    return rows.map(RedSocial.desdeFila);
  }

  async buscarPorId(id) {
    const { rows } = await this.#db.consultar(`SELECT id, nombre FROM personal_management.red_social WHERE id = $1`, [id]);
    return RedSocial.desdeFila(rows[0]);
  }

  /** @param {RedSocial} red */
  async crear(red) {
    const { rows } = await this.#db.consultar(
      `INSERT INTO personal_management.red_social (nombre) VALUES ($1) RETURNING id, nombre`,
      [red.nombre],
    );
    return RedSocial.desdeFila(rows[0]);
  }

  /** @param {RedSocial} red */
  async actualizar(id, red) {
    const { rows } = await this.#db.consultar(
      `UPDATE personal_management.red_social SET nombre = $2 WHERE id = $1 RETURNING id, nombre`,
      [id, red.nombre],
    );
    return RedSocial.desdeFila(rows[0]);
  }

  async eliminar(id) {
    const { rowCount } = await this.#db.consultar(`DELETE FROM personal_management.red_social WHERE id = $1`, [id]);
    return rowCount === 1;
  }
}

module.exports = new RedSocialRepository();
