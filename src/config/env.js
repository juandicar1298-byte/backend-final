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
  PORT: entero('PORT', entero('SERVER_PORT', 3000)),
  NODE_ENV: process.env.NODE_ENV || 'development',

  DATABASE_URL: requerida('DATABASE_URL'),
  DB_SSL: process.env.DB_SSL !== 'false',
  DB_POOL_MAX: entero('DB_POOL_MAX', 5),

  // Mismo secreto que srv-autenticacion: aquí solo se verifica el token.
  JWT_SECRET: requerida('JWT_SECRET'),
  CORS_ORIGINS: process.env.CORS_ORIGINS || '*',
});

module.exports = env;
