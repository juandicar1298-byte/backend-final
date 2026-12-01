'use strict';

const r = require('./reglas');

const TIPOS_TELEFONO = Object.freeze(['Celular', 'Fijo', 'Trabajo', 'Otro']);

/**
 * Cadenas de reglas por campo. Las usan los esquemas de las rutas y los
 * setters de las clases de dominio (misma regla en ambos lugares).
 */
const campos = {
  id: () => r.cadena(r.requerido(), r.entero(), r.positivo()),
  textoObligatorio: (max) => r.cadena(r.requerido(), r.texto(), r.recortar(), r.longitudMaxima(max)),
  fechaNacimiento: () => r.cadena(r.requerido(), r.fechaReal(), r.noFutura()),
  numeroTelefono: () => r.cadena(r.requerido(), r.texto(), r.recortar(), r.telefono()),
  tipoTelefono: () => r.cadena(r.requerido(), r.texto(), r.recortar(), r.unoDe(TIPOS_TELEFONO)),
  activo: () => r.cadena(r.opcional(), r.booleano()),
  booleanoObligatorio: () => r.cadena(r.requerido(), r.booleano()),
  urlPerfil: () => r.cadena(r.requerido(), r.texto(), r.recortar(), r.longitudMaxima(255), r.urlWeb()),
};

const persona = {
  nombres: campos.textoObligatorio(60),
  apellidos: campos.textoObligatorio(60),
  fechaNacimiento: campos.fechaNacimiento(),
  ciudad: campos.textoObligatorio(60),
};

const telefono = {
  numero: campos.numeroTelefono(),
  tipo: campos.tipoTelefono(),
  activo: campos.activo(),
  usuarioId: campos.id(),
};

module.exports = {
  TIPOS_TELEFONO,
  campos,
  // Parámetros de ruta
  paramId: { id: campos.id() },
  paramUsuarioId: { usuarioId: campos.id() },
  paramPerfil: { redSocialId: campos.id(), usuarioId: campos.id() },
  // Cuerpos
  persona,
  telefono,
  redSocial: { nombre: campos.textoObligatorio(45) },
  perfilSocial: { redSocialId: campos.id(), usuarioId: campos.id(), urlPerfil: campos.urlPerfil() },
  perfilSocialActualizar: { urlPerfil: campos.urlPerfil() },
};
