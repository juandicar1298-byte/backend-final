'use strict';

const AppError = require('../errors/AppError');
const PerfilSocial = require('../domain/PerfilSocial');
const perfilRepository = require('../repositories/PerfilSocialRepository');
const redSocialRepository = require('../repositories/RedSocialRepository');
const personaService = require('./personaService');

const NO_EXISTE = 'El perfil social no existe';

async function listar() {
  return perfilRepository.listar();
}

async function listarPorUsuario(usuarioId) {
  await personaService.asegurarExiste(usuarioId);
  return perfilRepository.listarPorUsuarios([usuarioId]);
}

async function crear(datos) {
  const perfil = new PerfilSocial(datos);
  await personaService.asegurarReferencia(perfil.usuarioId);
  if (!(await redSocialRepository.buscarPorId(perfil.redSocialId))) {
    throw AppError.solicitudInvalida('Datos inválidos', [{ campo: 'redSocialId', mensaje: 'La red social indicada no existe' }]);
  }
  try {
    return await perfilRepository.crear(perfil);
  } catch (err) {
    if (err.code === '23505') throw AppError.conflicto('La persona ya tiene un perfil en esa red social');
    if (err.code === '23503') throw AppError.solicitudInvalida('La persona o la red social indicada no existe');
    throw err;
  }
}

async function actualizar(redSocialId, usuarioId, { urlPerfil }) {
  const existente = await perfilRepository.buscar(redSocialId, usuarioId);
  if (!existente) throw AppError.noEncontrado(NO_EXISTE);
  existente.urlPerfil = urlPerfil; // el setter valida
  return perfilRepository.actualizarUrl(redSocialId, usuarioId, existente.urlPerfil);
}

async function eliminar(redSocialId, usuarioId) {
  if (!(await perfilRepository.buscar(redSocialId, usuarioId))) throw AppError.noEncontrado(NO_EXISTE);
  await perfilRepository.eliminar(redSocialId, usuarioId);
  return { mensaje: 'Perfil social eliminado', redSocialId, usuarioId };
}

module.exports = { listar, listarPorUsuario, crear, actualizar, eliminar };
