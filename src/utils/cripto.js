'use strict';

const crypto = require('node:crypto');
const env = require('../config/env');

/** Token aleatorio criptográficamente seguro (hex). */
const generarTokenAleatorio = (bytes = 32) => crypto.randomBytes(bytes).toString('hex');

/** Código numérico aleatorio de N dígitos (para el correo de verificación). */
const generarCodigoNumerico = (digitos = 6) =>
  crypto.randomInt(0, 10 ** digitos).toString().padStart(digitos, '0');

/**
 * Hash HMAC-SHA256 con un secreto del servidor. Se usa para guardar en BD
 * códigos de verificación, códigos OAuth y "state" sin dejarlos en claro.
 */
const hashSeguro = (valor) => crypto.createHmac('sha256', env.JWT_SECRET).update(String(valor)).digest('hex');

/** Comparación en tiempo constante de dos hashes hex. */
function compararHash(a, b) {
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

const minutosDesdeAhora = (minutos) => new Date(Date.now() + minutos * 60_000);

module.exports = { generarTokenAleatorio, generarCodigoNumerico, hashSeguro, compararHash, minutosDesdeAhora };
