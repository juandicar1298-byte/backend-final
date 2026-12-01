'use strict';

const bcrypt = require('bcryptjs');
const AppError = require('../errors/AppError');
const cuentaRepository = require('../repositories/CuentaRepository');
const verificacionService = require('./verificacionService');
const { emitirToken } = require('./tokenService');

const COSTO_BCRYPT = 10;
// Hash de relleno: se compara aunque el correo no exista para que el tiempo
// de respuesta no revele qué correos están registrados.
const HASH_RELLENO = bcrypt.hashSync('relleno-para-tiempo-constante', COSTO_BCRYPT);
const CREDENCIALES_INVALIDAS = 'Correo o contraseña incorrectos';

async function registrar({ correo, password, nombre }) {
  if (await cuentaRepository.buscarPorCorreo(correo)) {
    throw AppError.conflicto('Ya existe una cuenta con ese correo');
  }

  const passwordHash = await bcrypt.hash(password, COSTO_BCRYPT);

  let cuenta;
  try {
    cuenta = await cuentaRepository.crear({ correo, nombre, passwordHash, verificada: false });
  } catch (err) {
    if (err.code === '23505') throw AppError.conflicto('Ya existe una cuenta con ese correo');
    throw err;
  }

  // Si el correo falla, la cuenta queda creada y se informa para que pida reenvío.
  let correoEnviado = false;
  try {
    correoEnviado = await verificacionService.emitirCodigo(cuenta);
  } catch (err) {
    console.error('[Registro] No se pudo generar el código de verificación:', err.message);
  }

  return {
    mensaje: correoEnviado
      ? 'Cuenta creada. Te enviamos un código de verificación al correo.'
      : 'Cuenta creada, pero no fue posible enviar el correo de verificación. Usa "reenviar verificación".',
    correoEnviado,
    cuenta: cuenta.aPerfilPublico(),
  };
}

async function login({ correo, password }) {
  const cuenta = await cuentaRepository.buscarPorCorreo(correo);
  const hash = cuenta?.passwordHash || HASH_RELLENO;
  const coincide = await bcrypt.compare(password, hash);

  if (!cuenta || !cuenta.tieneContrasena() || !coincide) {
    throw AppError.noAutorizado(CREDENCIALES_INVALIDAS);
  }
  if (!cuenta.verificada) {
    throw AppError.prohibido('La cuenta no ha sido verificada. Revisa tu correo o solicita un nuevo código.');
  }
  return emitirToken(cuenta);
}

async function perfil(cuentaId) {
  const cuenta = await cuentaRepository.buscarPorId(cuentaId);
  if (!cuenta) throw AppError.noEncontrado('La cuenta ya no existe');
  return cuenta.aPerfilPublico();
}

module.exports = { registrar, login, perfil };
