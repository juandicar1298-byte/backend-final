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
  PORT: entero('PORT', entero('SERVER_PORT', 3001)),
  NODE_ENV: process.env.NODE_ENV || 'development',

  DATABASE_URL: requerida('DATABASE_URL'),
  DB_SSL: process.env.DB_SSL !== 'false',
  DB_POOL_MAX: entero('DB_POOL_MAX', 5),

  JWT_SECRET: requerida('JWT_SECRET'),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '1h',

  // URL pública de este servicio (para armar las URLs de retorno de OAuth)
  PUBLIC_URL: (process.env.PUBLIC_URL || `http://localhost:${entero('PORT', 3001)}`).replace(/\/+$/, ''),
  // A dónde redirige el callback OAuth con el código de un solo uso
  APP_REDIRECT_URL: process.env.APP_REDIRECT_URL || `http://localhost:${entero('PORT', 3001)}/api/auth/oauth/resultado`,
  CORS_ORIGINS: process.env.CORS_ORIGINS || '*',

  VERIFICACION_MINUTOS: Math.min(entero('VERIFICACION_MINUTOS', 15), 15),
  VERIFICACION_MAX_INTENTOS: Math.min(entero('VERIFICACION_MAX_INTENTOS', 5), 5),
  OAUTH_CODIGO_MINUTOS: Math.min(entero('OAUTH_CODIGO_MINUTOS', 5), 5),
  OAUTH_STATE_MINUTOS: entero('OAUTH_STATE_MINUTOS', 10),

  EMAILJS: Object.freeze({
    SERVICE_ID: process.env.EMAILJS_SERVICE_ID || '',
    TEMPLATE_ID: process.env.EMAILJS_TEMPLATE_ID || '',
    PUBLIC_KEY: process.env.EMAILJS_PUBLIC_KEY || '',
    PRIVATE_KEY: process.env.EMAILJS_PRIVATE_KEY || '',
  }),

  GOOGLE: Object.freeze({
    CLIENT_ID: process.env.GOOGLE_CLIENT_ID || '',
    CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET || '',
  }),

  FACEBOOK: Object.freeze({
    APP_ID: process.env.FACEBOOK_APP_ID || '',
    APP_SECRET: process.env.FACEBOOK_APP_SECRET || '',
    GRAPH_VERSION: process.env.FACEBOOK_GRAPH_VERSION || 'v23.0',
  }),
});

module.exports = env;
