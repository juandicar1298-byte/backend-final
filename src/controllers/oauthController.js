'use strict';

const oauthService = require('../services/oauthService');
const AppError = require('../errors/AppError');

/** GET /api/auth/{proveedor} -> redirección al proveedor */
const iniciar = (proveedor) => async (_req, res) => {
  res.redirect(302, await oauthService.iniciar(proveedor));
};

/** GET /api/auth/{proveedor}/callback -> redirección a APP_REDIRECT_URL con ?codigo= o ?error= */
const callback = (proveedor) => async (req, res) => {
  res.redirect(302, await oauthService.procesarCallback(proveedor, req.query));
};

/** POST /api/auth/oauth/token -> cambia el código de un solo uso por el JWT */
async function canjearCodigo(req, res) {
  res.json(await oauthService.canjearCodigo(req.validado.body));
}

/**
 * GET /api/auth/oauth/resultado -> página de prueba desde el navegador.
 * Muestra el código recibido (o el error) para probarlo luego en Postman.
 */
function resultado(req, res) {
  const { codigo, error } = req.query;
  if (typeof error === 'string' && error) {
    throw AppError.solicitudInvalida(error);
  }
  if (typeof codigo !== 'string' || !codigo) {
    throw AppError.solicitudInvalida('No se recibió ningún código', [{ campo: 'codigo', mensaje: 'Es obligatorio' }]);
  }
  res.json({
    mensaje: 'Código de un solo uso recibido. Cámbialo por el token antes de 5 minutos.',
    codigo,
    siguientePaso: { metodo: 'POST', ruta: '/api/auth/oauth/token', cuerpo: { codigo } },
  });
}

module.exports = { iniciar, callback, canjearCodigo, resultado };
