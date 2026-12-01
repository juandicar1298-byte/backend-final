'use strict';

const { Pool, types } = require('pg');
const env = require('./env');

// Las columnas DATE se devuelven como texto 'AAAA-MM-DD' (sin corrimiento de zona horaria).
types.setTypeParser(1082, (valor) => valor);

const LLAVE_PRIVADA = Symbol('BaseDatos');

/**
 * PATRÓN SINGLETON
 * ----------------
 * Un único pool de conexiones para todo el servicio. Crear un pool por
 * petición agotaría las conexiones del pooler de Supabase.
 * El constructor solo puede llamarse desde obtenerInstancia().
 */
class BaseDatos {
  static #instancia = null;
  #pool;

  constructor(llave) {
    if (llave !== LLAVE_PRIVADA) {
      throw new Error('Use BaseDatos.obtenerInstancia()');
    }
    this.#pool = new Pool({
      connectionString: env.DATABASE_URL,
      ssl: env.DB_SSL ? { rejectUnauthorized: false } : false,
      max: env.DB_POOL_MAX,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 15_000,
    });
    // Un error de un cliente inactivo no debe tumbar el proceso.
    this.#pool.on('error', (err) => console.error('[BD] Error en conexión inactiva:', err.message));
  }

  static obtenerInstancia() {
    if (!BaseDatos.#instancia) {
      BaseDatos.#instancia = new BaseDatos(LLAVE_PRIVADA);
    }
    return BaseDatos.#instancia;
  }

  /** Consulta parametrizada ($1, $2, ...). Nunca concatenar valores en el SQL. */
  consultar(sql, parametros = []) {
    return this.#pool.query(sql, parametros);
  }

  /**
   * Ejecuta fn(cliente) dentro de una transacción.
   * El cliente expone el mismo método query() que el pool.
   */
  async transaccion(fn) {
    const cliente = await this.#pool.connect();
    try {
      await cliente.query('BEGIN');
      const resultado = await fn(cliente);
      await cliente.query('COMMIT');
      return resultado;
    } catch (err) {
      try {
        await cliente.query('ROLLBACK');
      } catch (errRollback) {
        console.error('[BD] Error al hacer ROLLBACK:', errRollback.message);
      }
      throw err;
    } finally {
      cliente.release();
    }
  }

  /** Ejecutor por defecto para los repositorios (pool o cliente de transacción). */
  get ejecutor() {
    return this.#pool;
  }
}

module.exports = BaseDatos;
