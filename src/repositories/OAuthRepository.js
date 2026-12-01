'use strict';

const BaseDatos = require('../config/database');

/** PATRÓN REPOSITORY: SQL del "state" OAuth y de los códigos de un solo uso. */
class OAuthRepository {
  #db = BaseDatos.obtenerInstancia();

  async guardarState(stateHash, proveedor, expiraEn) {
    // Limpieza oportunista de states vencidos
    await this.#db.consultar(`DELETE FROM authentication.oauth_state WHERE expira_en < now()`);
    await this.#db.consultar(
      `INSERT INTO authentication.oauth_state (state_hash, proveedor, expira_en) VALUES ($1, $2, $3)`,
      [stateHash, proveedor, expiraEn],
    );
  }

  /** Borra el state (un solo uso) y dice si existía y seguía vigente. */
  async consumirState(stateHash, proveedor) {
    const { rows } = await this.#db.consultar(
      `DELETE FROM authentication.oauth_state
        WHERE state_hash = $1 AND proveedor = $2
        RETURNING (expira_en > now()) AS vigente`,
      [stateHash, proveedor],
    );
    return rows[0]?.vigente === true;
  }

  async crearCodigo(cuentaId, codigoHash, expiraEn) {
    await this.#db.consultar(`DELETE FROM authentication.codigo_oauth WHERE expira_en < now() - interval '1 day'`);
    await this.#db.consultar(
      `INSERT INTO authentication.codigo_oauth (cuenta_id, codigo_hash, expira_en) VALUES ($1, $2, $3)`,
      [cuentaId, codigoHash, expiraEn],
    );
  }

  /** Marca el código como usado de forma atómica. Devuelve el id de la cuenta o null. */
  async consumirCodigo(codigoHash) {
    const { rows } = await this.#db.consultar(
      `UPDATE authentication.codigo_oauth
          SET usado = TRUE
        WHERE codigo_hash = $1 AND usado = FALSE AND expira_en > now()
        RETURNING cuenta_id`,
      [codigoHash],
    );
    return rows[0]?.cuenta_id ?? null;
  }
}

module.exports = new OAuthRepository();
