'use strict';

const AppError = require('../errors/AppError');
const Persona = require('../domain/Persona');
const personaRepository = require('../repositories/PersonaRepository');
const telefonoRepository = require('../repositories/TelefonoRepository');
const perfilRepository = require('../repositories/PerfilSocialRepository');

const NO_EXISTE = 'La persona no existe o fue eliminada';

/** Agrupa una lista por usuarioId: Map<usuarioId, item[]> */
function agruparPorUsuario(items) {
  const mapa = new Map();
  for (const item of items) {
    if (!mapa.has(item.usuarioId)) mapa.set(item.usuarioId, []);
    mapa.get(item.usuarioId).push(item);
  }
  return mapa;
}

/** Carga teléfonos y perfiles de varias personas con 2 consultas (no una por persona). */
async function completarDetalle(personas) {
  const ids = personas.map((p) => p.id);
  const [telefonos, perfiles] = await Promise.all([
    telefonoRepository.listarPorUsuarios(ids),
    perfilRepository.listarPorUsuarios(ids),
  ]);
  const telefonosPorUsuario = agruparPorUsuario(telefonos);
  const perfilesPorUsuario = agruparPorUsuario(perfiles);
  for (const persona of personas) {
    persona.asignarTelefonos(telefonosPorUsuario.get(persona.id) || []);
    persona.asignarPerfilesSociales(perfilesPorUsuario.get(persona.id) || []);
  }
  return personas;
}

/** Lista personas activas, cada una con sus teléfonos y perfiles (lo usa srv-reportes). */
async function listar() {
  return completarDetalle(await personaRepository.listarActivas());
}

async function obtener(id) {
  const persona = await personaRepository.buscarActivaPorId(id);
  if (!persona) throw AppError.noEncontrado(NO_EXISTE);
  const [completa] = await completarDetalle([persona]);
  return completa;
}

async function crear(datos) {
  return personaRepository.crear(new Persona(datos));
}

async function actualizar(id, datos) {
  const actualizada = await personaRepository.actualizar(id, new Persona(datos));
  if (!actualizada) throw AppError.noEncontrado(NO_EXISTE);
  const [completa] = await completarDetalle([actualizada]);
  return completa;
}

async function eliminar(id) {
  if (!(await personaRepository.desactivar(id))) throw AppError.noEncontrado(NO_EXISTE);
  return { mensaje: 'Persona eliminada (borrado lógico)', id };
}

/** Lanza 404 si la persona no existe o está inactiva (rutas /usuario/:usuarioId). */
async function asegurarExiste(id) {
  if (!(await personaRepository.existeActiva(id))) throw AppError.noEncontrado(NO_EXISTE);
}

/** Lanza 400 si la persona referenciada en un cuerpo no existe o está inactiva. */
async function asegurarReferencia(id) {
  if (!(await personaRepository.existeActiva(id))) {
    throw AppError.solicitudInvalida('Datos inválidos', [
      { campo: 'usuarioId', mensaje: 'La persona indicada no existe o fue eliminada' },
    ]);
  }
}

module.exports = { listar, obtener, crear, actualizar, eliminar, asegurarExiste, asegurarReferencia };
