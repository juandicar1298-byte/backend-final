'use strict';

const { campos } = require('../validation/esquemas');
const { validarCampo } = require('../validation/validador');

/** Perfil de una persona en una red social (tabla PERFIL_SOCIAL, llave compuesta). */
class PerfilSocial {
  #redSocialId;
  #usuarioId;
  #urlPerfil;
  #redSocial;

  constructor({ redSocialId, usuarioId, urlPerfil, redSocial = null }) {
    this.#redSocialId = validarCampo('redSocialId', redSocialId, campos.id());
    this.#usuarioId = validarCampo('usuarioId', usuarioId, campos.id());
    this.urlPerfil = urlPerfil;
    this.#redSocial = redSocial;
  }

  static desdeFila(fila) {
    if (!fila) return null;
    return new PerfilSocial({
      redSocialId: fila.red_social_id,
      usuarioId: fila.usuario_id,
      urlPerfil: fila.url_perfil,
      redSocial: fila.red_social ?? null,
    });
  }

  get redSocialId() {
    return this.#redSocialId;
  }

  get usuarioId() {
    return this.#usuarioId;
  }

  /** Nombre de la red (solo lectura, viene del JOIN). */
  get redSocial() {
    return this.#redSocial;
  }

  get urlPerfil() {
    return this.#urlPerfil;
  }
  set urlPerfil(valor) {
    this.#urlPerfil = validarCampo('urlPerfil', valor, campos.urlPerfil());
  }

  toJSON() {
    return {
      redSocialId: this.#redSocialId,
      redSocial: this.#redSocial,
      usuarioId: this.#usuarioId,
      urlPerfil: this.#urlPerfil,
    };
  }
}

module.exports = PerfilSocial;
