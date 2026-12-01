'use strict';

const AppError = require('../errors/AppError');

const ERRORES_DE_CONEXION = new Set(['ECONNREFUSED', 'ENOTFOUND', 'ETIMEDOUT', 'ECONNRESET', 'EAI_AGAIN', '57P01', '53300']);

/**
 * Traduce errores de PostgreSQL que no se trataron en capas inferiores.
 * https://www.postgresql.org/docs/current/errcodes-appendix.html
 */
function traducirErrorPostgres(err, metodo) {
  switch (err.code) {
    case '23505':
      return new AppError(409, 'El registro ya existe');
    case '23503':
      return metodo === 'DELETE'
        ? new AppError(409, 'No se puede eliminar: tiene registros relacionados')
        : new AppError(400, 'Hace referencia a un registro que no existe');
    case '22001':
      return new AppError(400, 'Un valor supera el tamaño permitido');
    case '22P02':
    case '22007':
    case '22008':
    case '23514':
    case '23502':
      return new AppError(400, 'Datos inválidos');
    default:
      return null;
  }
}

/** 404 para cualquier ruta no definida. */
function rutaNoEncontrada(req, _res, next) {
  next(AppError.noEncontrado(`Ruta no encontrada: ${req.method} ${req.originalUrl}`));
}

/**
 * Manejador de errores centralizado. El cliente recibe siempre
 * { error, detalles } y nunca trazas, SQL ni datos internos.
 */
// eslint-disable-next-line no-unused-vars
function manejadorErrores(err, req, res, _next) {
  let error = err instanceof AppError ? err : null;

  if (!error && err.type === 'entity.parse.failed') {
    error = new AppError(400, 'El cuerpo de la petición no es un JSON válido');
  }
  if (!error && err.type === 'entity.too.large') {
    error = new AppError(413, 'El cuerpo de la petición es demasiado grande');
  }
  if (!error && typeof err.code === 'string') {
    error = traducirErrorPostgres(err, req.method);
    if (!error && ERRORES_DE_CONEXION.has(err.code)) {
      error = new AppError(503, 'La base de datos no está disponible en este momento');
    }
  }

  if (!error || error.status >= 500) {
    // El detalle se registra solo en el servidor.
    console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`, err);
  }
  if (!error) {
    error = new AppError(500, 'Error interno del servidor');
  }

  res.status(error.status).json({ error: error.message, detalles: error.detalles || [] });
}

module.exports = { manejadorErrores, rutaNoEncontrada };
