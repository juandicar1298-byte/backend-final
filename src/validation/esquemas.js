'use strict';

const r = require('./reglas');

const correo = () => r.cadena(r.requerido(), r.texto(), r.recortar(), r.minusculas(), r.longitudMaxima(254), r.correo());

module.exports = {
  registro: {
    correo: correo(),
    password: r.cadena(r.requerido(), r.texto(), r.longitudMaxima(72), r.contrasenaSegura()),
    nombre: r.cadena(r.requerido(), r.texto(), r.recortar(), r.longitudMaxima(100)),
  },
  verificar: {
    correo: correo(),
    codigo: r.cadena(r.requerido(), r.texto(), r.recortar(), r.patron(/^\d{6}$/, 'Debe tener 6 dígitos')),
  },
  reenviar: {
    correo: correo(),
  },
  login: {
    correo: correo(),
    password: r.cadena(r.requerido(), r.texto(), r.longitudMaxima(72)),
  },
  oauthToken: {
    codigo: r.cadena(r.requerido(), r.texto(), r.recortar(), r.patron(/^[a-f0-9]{64}$/, 'Formato de código inválido')),
  },
};
