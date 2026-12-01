'use strict';

const env = require('../config/env');
const AppError = require('../errors/AppError');
const BaseDatos = require('../config/database');
const cuentaRepository = require('../repositories/CuentaRepository');
const codigoRepository = require('../repositories/CodigoVerificacionRepository');
const correoService = require('./correoService');
const { generarCodigoNumerico, hashSeguro, compararHash, minutosDesdeAhora } = require('../utils/cripto');

const db = BaseDatos.obtenerInstancia();
const CODIGO_INVALIDO = 'El código es inválido, ya fue usado o venció. Solicita uno nuevo.';

/**
 * Genera un código nuevo (anulando los anteriores), guarda solo su hash
 * y lo envía por correo. Devuelve si el correo salió.
 */
async function emitirCodigo(cuenta) {
  const codigo = generarCodigoNumerico(6);

  await db.transaccion(async (cliente) => {
    await codigoRepository.anularPendientes(cuenta.id, cliente);
    await codigoRepository.crear(cuenta.id, hashSeguro(codigo), minutosDesdeAhora(env.VERIFICACION_MINUTOS), cliente);
  });

  return correoService.enviarCodigoVerificacion({
    correo: cuenta.correo,
    nombre: cuenta.nombre,
    codigo,
    minutos: env.VERIFICACION_MINUTOS,
  });
}

async function verificar({ correo, codigo }) {
  const cuenta = await cuentaRepository.buscarPorCorreo(correo);
  if (!cuenta) throw AppError.solicitudInvalida(CODIGO_INVALIDO);
  if (cuenta.verificada) throw AppError.solicitudInvalida('La cuenta ya está verificada; puedes iniciar sesión');

  const vigente = await codigoRepository.obtenerVigente(cuenta.id);
  if (!vigente || vigente.vencido) throw AppError.solicitudInvalida(CODIGO_INVALIDO);

  if (vigente.intentos >= env.VERIFICACION_MAX_INTENTOS) {
    throw AppError.solicitudInvalida('Superaste el número de intentos permitidos. Solicita un nuevo código.');
  }

  if (!compararHash(hashSeguro(codigo), vigente.codigo_hash)) {
    const intentos = await codigoRepository.registrarIntentoFallido(vigente.id);
    const restantes = Math.max(env.VERIFICACION_MAX_INTENTOS - intentos, 0);
    throw AppError.solicitudInvalida('Código incorrecto', [
      { campo: 'codigo', mensaje: `Intentos restantes: ${restantes}` },
    ]);
  }

  await db.transaccion(async (cliente) => {
    const consumido = await codigoRepository.consumir(vigente.id, env.VERIFICACION_MAX_INTENTOS, cliente);
    if (!consumido) throw AppError.solicitudInvalida(CODIGO_INVALIDO);
    await cuentaRepository.marcarVerificada(cuenta.id, cliente);
  });

  return { mensaje: 'Correo verificado. Ya puedes iniciar sesión.' };
}

async function reenviar({ correo }) {
  const respuestaGenerica = {
    mensaje: 'Si la cuenta existe y está pendiente de verificación, enviamos un nuevo código a tu correo.',
  };

  const cuenta = await cuentaRepository.buscarPorCorreo(correo);
  if (!cuenta || cuenta.verificada) return respuestaGenerica;

  const enviado = await emitirCodigo(cuenta);
  if (!enviado) {
    throw new AppError(502, 'No fue posible enviar el correo de verificación. Intenta de nuevo en unos minutos.');
  }
  return respuestaGenerica;
}

module.exports = { emitirCodigo, verificar, reenviar };
