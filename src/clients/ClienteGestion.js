'use strict';

const AppError = require('../errors/AppError');

/** Error de un servicio dependiente. "reintentable" indica si vale la pena volver a intentar. */
class ErrorServicioDependiente extends AppError {
  constructor(status, mensaje, reintentable) {
    super(status, mensaje);
    this.reintentable = reintentable;
  }
}

/**
 * Cliente HTTP(S) hacia srv-gestion. No se conecta a la base de datos:
 * pide los datos por la API, reenviando el token del usuario.
 */
class ClienteGestionHttp {
  #baseUrl;

  constructor(baseUrl) {
    this.#baseUrl = baseUrl;
  }

  /**
   * GET /api/usuarios -> personas activas con teléfonos y perfiles sociales.
   * @param {string} token JWT del usuario que pidió el reporte
   * @param {{signal?: AbortSignal}} opciones
   */
  async obtenerPersonas(token, { signal } = {}) {
    let respuesta;
    try {
      respuesta = await fetch(`${this.#baseUrl}/api/usuarios`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        signal,
      });
    } catch (err) {
      console.error('[Gestión] Sin respuesta:', err.name, err.message);
      throw new ErrorServicioDependiente(
        503,
        'El servicio de gestión de personal no responde. Intenta de nuevo en un minuto.',
        true,
      );
    }

    if (respuesta.status === 401) {
      throw new ErrorServicioDependiente(401, 'El servicio de gestión de personal rechazó el token', false);
    }
    if (!respuesta.ok) {
      console.error(`[Gestión] Respondió HTTP ${respuesta.status}`);
      throw new ErrorServicioDependiente(
        502,
        'El servicio de gestión de personal respondió con un error',
        respuesta.status >= 500,
      );
    }

    let datos;
    try {
      datos = await respuesta.json();
    } catch {
      throw new ErrorServicioDependiente(502, 'El servicio de gestión de personal envió una respuesta inválida', false);
    }
    if (!Array.isArray(datos)) {
      throw new ErrorServicioDependiente(502, 'El servicio de gestión de personal envió una respuesta inválida', false);
    }
    return datos;
  }
}

module.exports = { ClienteGestionHttp, ErrorServicioDependiente };
