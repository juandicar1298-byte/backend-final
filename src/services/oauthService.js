'use strict';

const env = require('../config/env');
const AppError = require('../errors/AppError');
const BaseDatos = require('../config/database');
const FabricaEstrategiasOAuth = require('../oauth/FabricaEstrategiasOAuth');
const cuentaRepository = require('../repositories/CuentaRepository');
const codigoRepository = require('../repositories/CodigoVerificacionRepository');
const oauthRepository = require('../repositories/OAuthRepository');
const { emitirToken } = require('./tokenService');
const { generarTokenAleatorio, hashSeguro, minutosDesdeAhora } = require('../utils/cripto');

const db = BaseDatos.obtenerInstancia();

/** Arma la URL de regreso a la app (APP_REDIRECT_URL) con codigo o error. Nunca con el JWT. */
function urlRegreso(parametros) {
  const base = env.APP_REDIRECT_URL;
  const separador = base.includes('?') ? '&' : '?';
  return `${base}${separador}${new URLSearchParams(parametros)}`;
}

/** Paso 1: genera el state, lo guarda (hash) en BD y devuelve la URL del proveedor. */
async function iniciar(proveedor) {
  const estrategia = FabricaEstrategiasOAuth.crear(proveedor);
  const state = generarTokenAleatorio(32);
  await oauthRepository.guardarState(hashSeguro(state), proveedor, minutosDesdeAhora(env.OAUTH_STATE_MINUTOS));
  return estrategia.urlAutorizacion(state);
}

/**
 * Una sola cuenta por correo:
 *  - si la identidad ya existe -> esa cuenta
 *  - si el correo ya existe -> se vincula la identidad (y si no estaba verificada se anula su contraseña)
 *  - si no -> se crea la cuenta (verificada, sin contraseña)
 */
async function resolverCuenta(perfil) {
  return db.transaccion(async (cliente) => {
    const porIdentidad = await cuentaRepository.buscarPorIdentidad(perfil.proveedor, perfil.proveedorUsuarioId, cliente);
    if (porIdentidad) return porIdentidad;

    const idExistente = await cuentaRepository.bloquearPorCorreo(perfil.correo, cliente);
    let cuentaId = idExistente;

    if (idExistente) {
      const existente = await cuentaRepository.buscarPorId(idExistente, cliente);
      if (!existente.verificada) {
        await cuentaRepository.anularContrasenaYVerificar(idExistente, cliente);
        await codigoRepository.anularPendientes(idExistente, cliente);
      }
    } else {
      const nueva = await cuentaRepository.crear(
        { correo: perfil.correo, nombre: perfil.nombre, passwordHash: null, verificada: true },
        cliente,
      );
      cuentaId = nueva.id;
    }

    await cuentaRepository.vincularIdentidad(cuentaId, perfil.proveedor, perfil.proveedorUsuarioId, cliente);
    return cuentaRepository.buscarPorId(cuentaId, cliente);
  });
}

/**
 * Paso 2: callback del proveedor. Siempre devuelve una URL de redirección
 * hacia APP_REDIRECT_URL, con ?codigo=... (éxito) o ?error=... (fallo).
 */
async function procesarCallback(proveedor, query) {
  let etiqueta = proveedor;
  try {
    const estrategia = FabricaEstrategiasOAuth.crear(proveedor);
    etiqueta = estrategia.etiqueta;

    if (query.error) {
      // El usuario canceló o negó permisos (access_denied)
      throw AppError.solicitudInvalida(`Se canceló el inicio de sesión con ${etiqueta}`);
    }
    const { code, state } = query;
    if (typeof code !== 'string' || typeof state !== 'string' || !code || !state) {
      throw AppError.solicitudInvalida(`Respuesta incompleta de ${etiqueta}`);
    }

    const stateValido = await oauthRepository.consumirState(hashSeguro(state), proveedor);
    if (!stateValido) {
      throw AppError.solicitudInvalida('El parámetro state es inválido o venció. Intenta iniciar sesión de nuevo.');
    }

    const perfil = await estrategia.obtenerPerfil(code);
    if (!perfil.correo) {
      throw AppError.solicitudInvalida(
        `${etiqueta} no entregó un correo electrónico. Autoriza el acceso al correo o usa otro método de ingreso.`,
      );
    }

    const cuenta = await resolverCuenta(perfil);

    const codigo = generarTokenAleatorio(32);
    await oauthRepository.crearCodigo(cuenta.id, hashSeguro(codigo), minutosDesdeAhora(env.OAUTH_CODIGO_MINUTOS));
    return urlRegreso({ codigo });
  } catch (err) {
    if (err instanceof AppError) return urlRegreso({ error: err.message });
    console.error(`[OAuth ${proveedor}] Error inesperado en el callback:`, err);
    return urlRegreso({ error: `No fue posible completar el inicio de sesión con ${etiqueta}` });
  }
}

/** Paso 3: la app cambia el código de un solo uso por el JWT. */
async function canjearCodigo({ codigo }) {
  const cuentaId = await oauthRepository.consumirCodigo(hashSeguro(codigo));
  if (!cuentaId) throw AppError.noAutorizado('El código es inválido, ya fue usado o venció');

  const cuenta = await cuentaRepository.buscarPorId(cuentaId);
  if (!cuenta) throw AppError.noAutorizado('La cuenta ya no existe');
  return emitirToken(cuenta);
}

module.exports = { iniciar, procesarCallback, canjearCodigo };
