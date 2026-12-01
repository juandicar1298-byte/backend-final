'use strict';

const EstrategiaOAuth = require('./EstrategiaOAuth');
const AppError = require('../errors/AppError');
const { AdaptadorPerfilGoogle } = require('./adaptadores');

const URL_AUTORIZACION = 'https://accounts.google.com/o/oauth2/v2/auth';
const URL_TOKEN = 'https://oauth2.googleapis.com/token';
const URL_PERFIL = 'https://openidconnect.googleapis.com/v1/userinfo';

class EstrategiaGoogle extends EstrategiaOAuth {
  #clientId;
  #clientSecret;

  constructor({ clientId, clientSecret, callbackUrl }) {
    super({ nombre: 'google', etiqueta: 'Google', callbackUrl, adaptador: new AdaptadorPerfilGoogle() });
    this.#clientId = clientId;
    this.#clientSecret = clientSecret;
  }

  estaConfigurada() {
    return Boolean(this.#clientId && this.#clientSecret);
  }

  urlAutorizacion(state) {
    const params = new URLSearchParams({
      client_id: this.#clientId,
      redirect_uri: this.callbackUrl,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      prompt: 'select_account',
    });
    return `${URL_AUTORIZACION}?${params}`;
  }

  async intercambiarCodigo(code) {
    const datos = await this.solicitarJson(URL_TOKEN, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: this.#clientId,
        client_secret: this.#clientSecret,
        redirect_uri: this.callbackUrl,
        grant_type: 'authorization_code',
      }),
    });
    if (!datos?.access_token) throw new AppError(502, 'Google no entregó un token de acceso');
    return datos.access_token;
  }

  async consultarPerfil(accessToken) {
    const perfil = await this.solicitarJson(URL_PERFIL, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!perfil?.sub) throw new AppError(502, 'Google no entregó los datos del perfil');
    return perfil;
  }
}

module.exports = EstrategiaGoogle;
