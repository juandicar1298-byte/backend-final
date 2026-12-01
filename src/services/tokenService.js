'use strict';

const jwt = require('jsonwebtoken');
const env = require('../config/env');

/**
 * Emite el JWT de sesión. Es el mismo para correo, Google y Facebook:
 * sub = id de la cuenta, correo y vencimiento (exp). Firmado con HS256.
 */
function emitirToken(cuenta) {
  const token = jwt.sign({ correo: cuenta.correo }, env.JWT_SECRET, {
    algorithm: 'HS256',
    subject: String(cuenta.id),
    expiresIn: env.JWT_EXPIRES_IN,
  });
  const { exp } = jwt.decode(token);
  return {
    token,
    tipo: 'Bearer',
    expiraEn: new Date(exp * 1000).toISOString(),
  };
}

module.exports = { emitirToken };
