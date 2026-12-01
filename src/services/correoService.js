'use strict';

const emailjs = require('@emailjs/nodejs');
const env = require('../config/env');

const configurado = () =>
  Boolean(env.EMAILJS.SERVICE_ID && env.EMAILJS.TEMPLATE_ID && env.EMAILJS.PUBLIC_KEY && env.EMAILJS.PRIVATE_KEY);

/**
 * Envía el código de verificación con EmailJS desde el backend.
 * Nunca lanza: devuelve true/false para que el registro no se caiga si el
 * correo falla (la persona puede pedir reenvío).
 *
 * Variables que debe tener la plantilla de EmailJS:
 *   {{to_email}} (en el campo "To Email"), {{to_name}}, {{codigo}}, {{minutos}}
 */
async function enviarCodigoVerificacion({ correo, nombre, codigo, minutos }) {
  if (!configurado()) {
    console.error('[EmailJS] Faltan variables EMAILJS_* en el entorno; no se envió el correo.');
    return false;
  }
  try {
    await emailjs.send(
      env.EMAILJS.SERVICE_ID,
      env.EMAILJS.TEMPLATE_ID,
      { to_email: correo, to_name: nombre, codigo, minutos: String(minutos) },
      { publicKey: env.EMAILJS.PUBLIC_KEY, privateKey: env.EMAILJS.PRIVATE_KEY },
    );
    return true;
  } catch (err) {
    // EmailJS responde { status, text }. Se registra solo en el servidor.
    console.error('[EmailJS] Error al enviar el correo:', err?.status, err?.text || err?.message);
    return false;
  }
}

module.exports = { enviarCodigoVerificacion };
