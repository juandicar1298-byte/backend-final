'use strict';

/**
 * Error controlado de la aplicación. Lleva el código HTTP, un mensaje
 * para el cliente y, opcionalmente, el detalle por campo.
 * El manejador central lo traduce a { error, detalles }.
 */
class AppError extends Error {
  constructor(status, mensaje, detalles = []) {
    super(mensaje);
    this.name = 'AppError';
    this.status = status;
    this.detalles = detalles;
  }

  static solicitudInvalida(mensaje, detalles = []) {
    return new AppError(400, mensaje, detalles);
  }

  static noAutorizado(mensaje = 'No autorizado') {
    return new AppError(401, mensaje);
  }

  static prohibido(mensaje) {
    return new AppError(403, mensaje);
  }

  static noEncontrado(mensaje = 'Recurso no encontrado') {
    return new AppError(404, mensaje);
  }

  static conflicto(mensaje) {
    return new AppError(409, mensaje);
  }

  static servicioNoDisponible(mensaje) {
    return new AppError(503, mensaje);
  }
}

module.exports = AppError;
