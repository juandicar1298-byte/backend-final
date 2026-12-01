'use strict';

const AppError = require('../errors/AppError');
const RedSocial = require('../domain/RedSocial');
const redSocialRepository = require('../repositories/RedSocialRepository');

const NO_EXISTE = 'La red social no existe';
const DUPLICADA = 'Ya existe una red social con ese nombre';

async function listar() {
  return redSocialRepository.listar();
}

async function crear(datos) {
  try {
    return await redSocialRepository.crear(new RedSocial(datos));
  } catch (err) {
    if (err.code === '23505') throw AppError.conflicto(DUPLICADA);
    throw err;
  }
}

async function actualizar(id, datos) {
  let actualizada;
  try {
    actualizada = await redSocialRepository.actualizar(id, new RedSocial(datos));
  } catch (err) {
    if (err.code === '23505') throw AppError.conflicto(DUPLICADA);
    throw err;
  }
  if (!actualizada) throw AppError.noEncontrado(NO_EXISTE);
  return actualizada;
}

async function eliminar(id) {
  let eliminada;
  try {
    eliminada = await redSocialRepository.eliminar(id);
  } catch (err) {
    // 23503: la red tiene perfiles sociales asociados (FK)
    if (err.code === '23503') {
      throw AppError.conflicto('No se puede eliminar la red social porque tiene perfiles asociados');
    }
    throw err;
  }
  if (!eliminada) throw AppError.noEncontrado(NO_EXISTE);
  return { mensaje: 'Red social eliminada', id };
}

module.exports = { listar, crear, actualizar, eliminar };
