'use strict';

const env = require('../config/env');
const AppError = require('../errors/AppError');
const EstrategiaGoogle = require('./EstrategiaGoogle');
const EstrategiaFacebook = require('./EstrategiaFacebook');

/**
 * PATRÓN FACTORY METHOD
 * ---------------------
 * Crea la estrategia OAuth correcta a partir del nombre del proveedor.
 * El controlador y el servicio nunca hacen "new EstrategiaGoogle(...)":
 * agregar un proveedor nuevo solo exige registrarlo aquí.
 */
class FabricaEstrategiasOAuth {
  static #creadores = {
    google: () =>
      new EstrategiaGoogle({
        clientId: env.GOOGLE.CLIENT_ID,
        clientSecret: env.GOOGLE.CLIENT_SECRET,
        callbackUrl: `${env.PUBLIC_URL}/api/auth/google/callback`,
      }),
    facebook: () =>
      new EstrategiaFacebook({
        appId: env.FACEBOOK.APP_ID,
        appSecret: env.FACEBOOK.APP_SECRET,
        version: env.FACEBOOK.GRAPH_VERSION,
        callbackUrl: `${env.PUBLIC_URL}/api/auth/facebook/callback`,
      }),
  };

  static #cache = new Map();

  /** @returns {import('./EstrategiaOAuth')} */
  static crear(proveedor) {
    const creador = FabricaEstrategiasOAuth.#creadores[proveedor];
    if (!creador) {
      throw AppError.noEncontrado(`Proveedor OAuth no soportado: ${proveedor}`);
    }
    if (!FabricaEstrategiasOAuth.#cache.has(proveedor)) {
      FabricaEstrategiasOAuth.#cache.set(proveedor, creador());
    }
    const estrategia = FabricaEstrategiasOAuth.#cache.get(proveedor);
    if (!estrategia.estaConfigurada()) {
      throw AppError.servicioNoDisponible(`El inicio de sesión con ${estrategia.etiqueta} no está configurado en el servidor`);
    }
    return estrategia;
  }
}

module.exports = FabricaEstrategiasOAuth;
