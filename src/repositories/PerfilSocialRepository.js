'use strict';

const BaseDatos = require('../config/database');
const PerfilSocial = require('../domain/PerfilSocial');

const SELECT_PERFIL = `
  SELECT p.red_social_id, p.usuario_id, p.url_perfil, r.nombre AS red_social
    FROM personal_management.perfil_social p
    JOIN personal_management.red_social r ON r.id = p.red_social_id
    JOIN personal_management.usuario u ON u.id = p.usuario_id AND u.estado = 1`;

/** PATRÓN REPOSITORY: SQL de perfiles sociales (llave compuesta red + persona). */
class PerfilSocialRepository {
  #db = BaseDatos.obtenerInstancia();

  async listar() {
    const { rows } = await this.#db.consultar(`${SELECT_PERFIL} ORDER BY p.usuario_id, r.nombre`);
    return rows.map(PerfilSocial.desdeFila);
  }

  async listarPorUsuarios(usuarioIds) {
    if (!usuarioIds.length) return [];
    const { rows } = await this.#db.consultar(
      `${SELECT_PERFIL} WHERE p.usuario_id = ANY($1::int[]) ORDER BY r.nombre`,
      [usuarioIds],
    );
    return rows.map(PerfilSocial.desdeFila);
  }

  async buscar(redSocialId, usuarioId) {
    const { rows } = await this.#db.consultar(`${SELECT_PERFIL} WHERE p.red_social_id = $1 AND p.usuario_id = $2`, [
      redSocialId,
      usuarioId,
    ]);
    return PerfilSocial.desdeFila(rows[0]);
  }

  /** @param {PerfilSocial} perfil */
  async crear(perfil) {
    await this.#db.consultar(
      `INSERT INTO personal_management.perfil_social (red_social_id, usuario_id, url_perfil) VALUES ($1, $2, $3)`,
      [perfil.redSocialId, perfil.usuarioId, perfil.urlPerfil],
    );
    return this.buscar(perfil.redSocialId, perfil.usuarioId);
  }

  async actualizarUrl(redSocialId, usuarioId, urlPerfil) {
    const { rowCount } = await this.#db.consultar(
      `UPDATE personal_management.perfil_social SET url_perfil = $3 WHERE red_social_id = $1 AND usuario_id = $2`,
      [redSocialId, usuarioId, urlPerfil],
    );
    return rowCount === 1 ? this.buscar(redSocialId, usuarioId) : null;
  }

  async eliminar(redSocialId, usuarioId) {
    const { rowCount } = await this.#db.consultar(
      `DELETE FROM personal_management.perfil_social WHERE red_social_id = $1 AND usuario_id = $2`,
      [redSocialId, usuarioId],
    );
    return rowCount === 1;
  }
}

module.exports = new PerfilSocialRepository();
