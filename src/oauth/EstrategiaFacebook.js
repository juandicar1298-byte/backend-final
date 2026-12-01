'use strict';

const EstrategiaOAuth = require('./EstrategiaOAuth');
const AppError = require('../errors/AppError');
const { AdaptadorPerfilFacebook } = require('./adaptadores');

class EstrategiaFacebook extends EstrategiaOAuth {
  #appId;
  #appSecret;
  #version;

  constructor({ appId, appSecret, version, callbackUrl }) {
    super({ nombre: 'facebook', etiqueta: 'Facebook', callbackUrl, adaptador: new AdaptadorPerfilFacebook() });
    this.#appId = appId;
    this.#appSecret = appSecret;
    this.#version = version;
  }

  estaConfigurada() {
    return Boolean(this.#appId && this.#appSecret);
  }

  urlAutorizacion(state) {
    const params = new URLSearchParams({
      client_id: this.#appId,
      redirect_uri: this.callbackUrl,
      response_type: 'code',
      scope: 'email,public_profile',
      state,
    });
    return `https://www.facebook.com/${this.#version}/dialog/oauth?${params}`;
  }

  async intercambiarCodigo(code) {
    const params = new URLSearchParams({
      client_id: this.#appId,
      client_secret: this.#appSecret,
      redirect_uri: this.callbackUrl,
      code,
    });
    const datos = await this.solicitarJson(`https://graph.facebook.com/${this.#version}/oauth/access_token?${params}`);
    if (!datos?.access_token) throw new AppError(502, 'Facebook no entregó un token de acceso');
    return datos.access_token;
  }

  async consultarPerfil(accessToken) {
    const params = new URLSearchParams({ fields: 'id,name,email', access_token: accessToken });
    const perfil = await this.solicitarJson(`https://graph.facebook.com/${this.#version}/me?${params}`);
    if (!perfil?.id) throw new AppError(502, 'Facebook no entregó los datos del perfil');
    return perfil;
  }
}

module.exports = EstrategiaFacebook;
