'use strict';

const BaseDatos = require('../config/database');
const Telefono = require('../domain/Telefono');

const COLUMNAS = 't.id, t.numero, t.tipo, t.activo, t.usuario_id';

/** PATRÓN REPOSITORY: SQL de teléfonos. Solo muestra teléfonos de personas activas. */
class TelefonoRepository {
  #db = BaseDatos.obtenerInstancia();

  async listar() {
    const { rows } = await this.#db.consultar(
      `SELECT ${COLUMNAS}
         FROM personal_management.telefono t
         JOIN personal_management.usuario u ON u.id = t.usuario_id AND u.estado = 1
        ORDER BY t.usuario_id, t.id`,
    );
    return rows.map(Telefono.desdeFila);
  }

  async listarPorUsuarios(usuarioIds) {
    if (!usuarioIds.length) return [];
    const { rows } = await this.#db.consultar(
      `SELECT ${COLUMNAS} FROM personal_management.telefono t WHERE t.usuario_id = ANY($1::int[]) ORDER BY t.id`,
      [usuarioIds],
    );
    return rows.map(Telefono.desdeFila);
  }

  async buscarPorId(id) {
    const { rows } = await this.#db.consultar(
      `SELECT ${COLUMNAS}
         FROM personal_management.telefono t
         JOIN personal_management.usuario u ON u.id = t.usuario_id AND u.estado = 1
        WHERE t.id = $1`,
      [id],
    );
    return Telefono.desdeFila(rows[0]);
  }

  /** @param {Telefono} telefono */
  async crear(telefono) {
    const { rows } = await this.#db.consultar(
      `INSERT INTO personal_management.telefono AS t (numero, tipo, activo, usuario_id)
       VALUES ($1, $2, $3, $4)
       RETURNING ${COLUMNAS}`,
      [telefono.numero, telefono.tipo, telefono.activo, telefono.usuarioId],
    );
    return Telefono.desdeFila(rows[0]);
  }

  /** @param {Telefono} telefono */
  async actualizar(telefono) {
    const { rows } = await this.#db.consultar(
      `UPDATE personal_management.telefono AS t
          SET numero = $2, tipo = $3, activo = $4, usuario_id = $5
        WHERE t.id = $1
        RETURNING ${COLUMNAS}`,
      [telefono.id, telefono.numero, telefono.tipo, telefono.activo, telefono.usuarioId],
    );
    return Telefono.desdeFila(rows[0]);
  }

  async eliminar(id) {
    const { rowCount } = await this.#db.consultar(`DELETE FROM personal_management.telefono WHERE id = $1`, [id]);
    return rowCount === 1;
  }
}

module.exports = new TelefonoRepository();
