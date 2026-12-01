'use strict';

const AppError = require('../errors/AppError');
const Telefono = require('../domain/Telefono');
const telefonoRepository = require('../repositories/TelefonoRepository');
const personaService = require('./personaService');

const NO_EXISTE = 'El teléfono no existe';

async function listar() {
  return telefonoRepository.listar();
}

async function listarPorUsuario(usuarioId) {
  await personaService.asegurarExiste(usuarioId);
  return telefonoRepository.listarPorUsuarios([usuarioId]);
}

async function crear(datos) {
  await personaService.asegurarReferencia(datos.usuarioId);
  return telefonoRepository.crear(new Telefono(datos));
}

async function actualizar(id, datos) {
  const telefono = await telefonoRepository.buscarPorId(id);
  if (!telefono) throw AppError.noEncontrado(NO_EXISTE);

  if (datos.usuarioId !== telefono.usuarioId) {
    await personaService.asegurarReferencia(datos.usuarioId);
  }
  // Los setters validan cada valor
  telefono.numero = datos.numero;
  telefono.tipo = datos.tipo;
  telefono.usuarioId = datos.usuarioId;
  if (datos.activo !== undefined) telefono.activo = datos.activo;

  const actualizado = await telefonoRepository.actualizar(telefono);
  if (!actualizado) throw AppError.noEncontrado(NO_EXISTE);
  return actualizado;
}

async function eliminar(id) {
  if (!(await telefonoRepository.buscarPorId(id))) throw AppError.noEncontrado(NO_EXISTE);
  await telefonoRepository.eliminar(id);
  return { mensaje: 'Teléfono eliminado', id };
}

module.exports = { listar, listarPorUsuario, crear, actualizar, eliminar };
