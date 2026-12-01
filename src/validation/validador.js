'use strict';

const AppError = require('../errors/AppError');

/**
 * Valida un objeto contra un esquema { campo: cadenaDeReglas }.
 * Solo se conservan los campos del esquema: lo que el cliente no debe
 * enviar (edad, estado, verificación, etc.) se descarta.
 * @returns {{ valores: object, detalles: {campo: string, mensaje: string}[] }}
 */
function validarObjeto(esquema, datos) {
  const fuente = datos && typeof datos === 'object' ? datos : {};
  const valores = {};
  const detalles = [];

  for (const [campo, cadenaReglas] of Object.entries(esquema)) {
    const contexto = { campo, valor: fuente[campo] };
    const mensaje = cadenaReglas.manejar(contexto);
    if (mensaje) {
      detalles.push({ campo, mensaje });
    } else if (contexto.valor !== undefined && contexto.valor !== null) {
      valores[campo] = contexto.valor;
    }
  }
  return { valores, detalles };
}

/** Valida un único valor y lanza 400 si no cumple. Lo usan los setters del dominio. */
function validarCampo(campo, valor, cadenaReglas) {
  const contexto = { campo, valor };
  const mensaje = cadenaReglas.manejar(contexto);
  if (mensaje) {
    throw AppError.solicitudInvalida('Datos inválidos', [{ campo, mensaje }]);
  }
  return contexto.valor;
}

/**
 * Middleware: valida req[origen] y deja el resultado limpio en req.validado[origen].
 */
function validar(esquema, origen = 'body') {
  return (req, _res, next) => {
    const { valores, detalles } = validarObjeto(esquema, req[origen]);
    if (detalles.length) {
      throw AppError.solicitudInvalida('Datos inválidos', detalles);
    }
    req.validado = { ...(req.validado || {}), [origen]: valores };
    next();
  };
}

module.exports = { validarObjeto, validarCampo, validar };
