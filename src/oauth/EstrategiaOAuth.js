'use strict';

const AppError = require('../errors/AppError');

const TIEMPO_ESPERA_MS = 10_000;

/**
 * PATRÓN STRATEGY
 * ---------------
 * Interfaz común para los proveedores OAuth 2.0 (flujo Authorization Code).
 * El servicio de OAuth trabaja con "una estrategia" sin saber si es Google
 * o Facebook: cada subclase define URLs, intercambio del código y consulta
 * del perfil. obtenerPerfil() es el algoritmo común (Template Method).
 */
class EstrategiaOAuth {
  #adaptador;

  constructor({ nombre, etiqueta, callbackUrl, adaptador }) {
    this.nombre = nombre;
    this.etiqueta = etiqueta;
    this.callbackUrl = callbackUrl;
    this.#adaptador = adaptador;
  }

  /** ¿Tiene credenciales en variables de entorno? */
  estaConfigurada() {
    throw new Error('estaConfigurada() debe implementarse');
  }

  /** URL del proveedor a la que se redirige al usuario. */
  urlAutorizacion(_state) {
    throw new Error('urlAutorizacion() debe implementarse');
  }

  /** Cambia el "code" del callback por un access token del proveedor. */
  async intercambiarCodigo(_code) {
    throw new Error('intercambiarCodigo() debe implementarse');
  }

  /** Consulta los datos del usuario con el access token. */
  async consultarPerfil(_accessToken) {
    throw new Error('consultarPerfil() debe implementarse');
  }

  /** Flujo común: code -> access token -> perfil del proveedor -> PerfilOAuth. */
  async obtenerPerfil(code) {
    const accessToken = await this.intercambiarCodigo(code);
    const datos = await this.consultarPerfil(accessToken);
    return this.#adaptador.adaptar(datos);
  }

  /** fetch con tiempo de espera y errores controlados hacia el proveedor. */
  async solicitarJson(url, opciones = {}) {
    let respuesta;
    try {
      respuesta = await fetch(url, { ...opciones, signal: AbortSignal.timeout(TIEMPO_ESPERA_MS) });
    } catch (err) {
      console.error(`[OAuth ${this.nombre}] Error de red:`, err.message);
      throw new AppError(502, `No fue posible comunicarse con ${this.etiqueta}`);
    }

    let cuerpo = null;
    try {
      cuerpo = await respuesta.json();
    } catch {
      /* respuesta sin JSON */
    }

    if (!respuesta.ok) {
      // El detalle del proveedor queda solo en el log del servidor.
      console.error(`[OAuth ${this.nombre}] HTTP ${respuesta.status}:`, JSON.stringify(cuerpo));
      throw new AppError(502, `${this.etiqueta} rechazó la solicitud de inicio de sesión`);
    }
    return cuerpo;
  }
}

module.exports = EstrategiaOAuth;
