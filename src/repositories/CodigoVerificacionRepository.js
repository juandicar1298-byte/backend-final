'use strict';

const BaseDatos = require('../config/database');

/** PATRÓN REPOSITORY: SQL de los códigos de verificación de correo. */
class CodigoVerificacionRepository {
  #db = BaseDatos.obtenerInstancia();

  /** Un reenvío anula los códigos anteriores que no se usaron. */
  async anularPendientes(cuentaId, ejecutor = this.#db.ejecutor) {
    await ejecutor.query(
      `UPDATE authentication.codigo_verificacion
          SET anulado = TRUE
        WHERE cuenta_id = $1 AND usado = FALSE AND anulado = FALSE`,
      [cuentaId],
    );
  }

  async crear(cuentaId, codigoHash, expiraEn, ejecutor = this.#db.ejecutor) {
    await ejecutor.query(
      `INSERT INTO authentication.codigo_verificacion (cuenta_id, codigo_hash, expira_en)
       VALUES ($1, $2, $3)`,
      [cuentaId, codigoHash, expiraEn],
    );
  }

  /** El código vigente es el último que no se ha usado ni anulado. */
  async obtenerVigente(cuentaId) {
    const { rows } = await this.#db.consultar(
      `SELECT id, codigo_hash, intentos, (expira_en <= now()) AS vencido
         FROM authentication.codigo_verificacion
        WHERE cuenta_id = $1 AND usado = FALSE AND anulado = FALSE
        ORDER BY creado_en DESC, id DESC
        LIMIT 1`,
      [cuentaId],
    );
    return rows[0] || null;
  }

  async registrarIntentoFallido(id) {
    const { rows } = await this.#db.consultar(
      `UPDATE authentication.codigo_verificacion SET intentos = intentos + 1 WHERE id = $1 RETURNING intentos`,
      [id],
    );
    return rows[0]?.intentos ?? 0;
  }

  /** Marca el código como usado solo si sigue disponible (un solo uso, incluso con peticiones simultáneas). */
  async consumir(id, maxIntentos, ejecutor = this.#db.ejecutor) {
    const { rowCount } = await ejecutor.query(
      `UPDATE authentication.codigo_verificacion
          SET usado = TRUE
        WHERE id = $1 AND usado = FALSE AND anulado = FALSE AND expira_en > now() AND intentos < $2`,
      [id, maxIntentos],
    );
    return rowCount === 1;
  }
}

module.exports = new CodigoVerificacionRepository();
