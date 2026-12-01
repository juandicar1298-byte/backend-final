'use strict';

const jwt = require('jsonwebtoken');
const AppError = require('../errors/AppError');
const env = require('../config/env');

/**
 * Verifica el encabezado Authorization: Bearer <token>.
 * Responde 401 si falta, es falso o expiró. Deja la cuenta en req.cuenta.
 */
function autenticar(req, _res, next) {
  const encabezado = req.get('Authorization') || '';
  const [tipo, token] = encabezado.split(' ');

  if (tipo !== 'Bearer' || !token) {
    throw AppError.noAutorizado('Falta el token de acceso (Authorization: Bearer <token>)');
  }

  let datos;
  try {
    datos = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch (err) {
    if (err.name === 'TokenExpiredError') throw AppError.noAutorizado('El token expiró, inicia sesión de nuevo');
    throw AppError.noAutorizado('Token inválido');
  }

  const id = Number(datos.sub);
  if (!Number.isInteger(id) || id <= 0 || !datos.correo) {
    throw AppError.noAutorizado('Token inválido');
  }

  req.cuenta = { id, correo: datos.correo };
  req.token = token;
  next();
}

module.exports = autenticar;
