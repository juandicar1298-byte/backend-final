'use strict';

const BaseDatos = require('../config/database');
const Cuenta = require('../domain/Cuenta');

const SELECT_CUENTA = `
  SELECT c.id, c.correo, c.nombre, c.password_hash, c.verificada, c.creada_en,
         COALESCE(array_agg(i.proveedor ORDER BY i.proveedor) FILTER (WHERE i.proveedor IS NOT NULL), '{}') AS proveedores
    FROM authentication.cuenta c
    LEFT JOIN authentication.identidad_oauth i ON i.cuenta_id = c.id`;

/**
 * PATRÓN REPOSITORY: todo el SQL de cuentas e identidades vive aquí.
 * Los servicios no conocen tablas ni consultas.
 */
class CuentaRepository {
  #db = BaseDatos.obtenerInstancia();

  async buscarPorCorreo(correo, ejecutor = this.#db.ejecutor) {
    const { rows } = await ejecutor.query(`${SELECT_CUENTA} WHERE c.correo = $1 GROUP BY c.id`, [correo]);
    return Cuenta.desdeFila(rows[0]);
  }

  async buscarPorId(id, ejecutor = this.#db.ejecutor) {
    const { rows } = await ejecutor.query(`${SELECT_CUENTA} WHERE c.id = $1 GROUP BY c.id`, [id]);
    return Cuenta.desdeFila(rows[0]);
  }

  async buscarPorIdentidad(proveedor, proveedorUsuarioId, ejecutor = this.#db.ejecutor) {
    const { rows } = await ejecutor.query(
      `SELECT cuenta_id FROM authentication.identidad_oauth WHERE proveedor = $1 AND proveedor_usuario_id = $2`,
      [proveedor, proveedorUsuarioId],
    );
    return rows[0] ? this.buscarPorId(rows[0].cuenta_id, ejecutor) : null;
  }

  /** Bloquea la fila de la cuenta (dentro de una transacción) para evitar carreras. */
  async bloquearPorCorreo(correo, ejecutor) {
    const { rows } = await ejecutor.query(
      `SELECT id FROM authentication.cuenta WHERE correo = $1 FOR UPDATE`,
      [correo],
    );
    return rows[0]?.id ?? null;
  }

  async crear({ correo, nombre, passwordHash = null, verificada = false }, ejecutor = this.#db.ejecutor) {
    const { rows } = await ejecutor.query(
      `INSERT INTO authentication.cuenta (correo, nombre, password_hash, verificada)
       VALUES ($1, $2, $3, $4)
       RETURNING id, correo, nombre, password_hash, verificada, creada_en`,
      [correo, nombre, passwordHash, verificada],
    );
    return Cuenta.desdeFila(rows[0]);
  }

  async marcarVerificada(id, ejecutor = this.#db.ejecutor) {
    await ejecutor.query(
      `UPDATE authentication.cuenta SET verificada = TRUE, actualizada_en = now() WHERE id = $1`,
      [id],
    );
  }

  /**
   * Cuando una cuenta sin verificar se vincula a Google/Facebook, se anula su
   * contraseña (nadie demostró ser dueño del correo con ella) y queda verificada.
   */
  async anularContrasenaYVerificar(id, ejecutor = this.#db.ejecutor) {
    await ejecutor.query(
      `UPDATE authentication.cuenta
          SET password_hash = NULL, verificada = TRUE, actualizada_en = now()
        WHERE id = $1`,
      [id],
    );
  }

  async vincularIdentidad(cuentaId, proveedor, proveedorUsuarioId, ejecutor = this.#db.ejecutor) {
    await ejecutor.query(
      `INSERT INTO authentication.identidad_oauth (cuenta_id, proveedor, proveedor_usuario_id)
       VALUES ($1, $2, $3)
       ON CONFLICT (cuenta_id, proveedor) DO UPDATE SET proveedor_usuario_id = EXCLUDED.proveedor_usuario_id`,
      [cuentaId, proveedor, proveedorUsuarioId],
    );
  }
}

module.exports = new CuentaRepository();
