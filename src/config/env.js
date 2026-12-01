'use strict';

// Carga .env en local (Node >= 20.12). En Render las variables vienen del panel.
try {
  process.loadEnvFile();
} catch {
  /* sin archivo .env: se usan las variables del entorno */
}

function requerida(nombre) {
  const valor = process.env[nombre];
  if (!valor) {
    throw new Error(`Falta la variable de entorno obligatoria ${nombre}`);
  }
  return valor;
}

const entero = (nombre, porDefecto) => {
  const valor = Number.parseInt(process.env[nombre] ?? '', 10);
  return Number.isNaN(valor) ? porDefecto : valor;
};

const env = Object.freeze({
  PORT: entero('PORT', entero('SERVER_PORT', 3002)),
  NODE_ENV: process.env.NODE_ENV || 'development',

  // Mismo secreto que srv-autenticacion: aquí solo se verifica el token.
  JWT_SECRET: requerida('JWT_SECRET'),
  CORS_ORIGINS: process.env.CORS_ORIGINS || '*',

  // Dirección pública de srv-gestion (sin / final)
  GESTION_URL: requerida('GESTION_URL').replace(/\/+$/, ''),
  // Render gratis tarda ~1 minuto en despertar: tiempos amplios
  GESTION_TIMEOUT_MS: entero('GESTION_TIMEOUT_MS', 60_000),
  GESTION_INTENTOS: Math.max(entero('GESTION_INTENTOS', 2), 1),
  GESTION_ESPERA_REINTENTO_MS: entero('GESTION_ESPERA_REINTENTO_MS', 3_000),
});

module.exports = env;
