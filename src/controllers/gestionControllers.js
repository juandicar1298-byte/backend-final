'use strict';

const personaService = require('../services/personaService');
const telefonoService = require('../services/telefonoService');
const redSocialService = require('../services/redSocialService');
const perfilSocialService = require('../services/perfilSocialService');

// Controladores: solo traducen HTTP <-> servicio. Sin SQL ni reglas de negocio.
// Los datos ya validados vienen en req.validado.{params, body}.

const personas = {
  listar: async (_req, res) => res.json(await personaService.listar()),
  obtener: async (req, res) => res.json(await personaService.obtener(req.validado.params.id)),
  crear: async (req, res) => res.status(201).json(await personaService.crear(req.validado.body)),
  actualizar: async (req, res) => res.json(await personaService.actualizar(req.validado.params.id, req.validado.body)),
  eliminar: async (req, res) => res.json(await personaService.eliminar(req.validado.params.id)),
};

const telefonos = {
  listar: async (_req, res) => res.json(await telefonoService.listar()),
  listarPorUsuario: async (req, res) => res.json(await telefonoService.listarPorUsuario(req.validado.params.usuarioId)),
  crear: async (req, res) => res.status(201).json(await telefonoService.crear(req.validado.body)),
  actualizar: async (req, res) => res.json(await telefonoService.actualizar(req.validado.params.id, req.validado.body)),
  eliminar: async (req, res) => res.json(await telefonoService.eliminar(req.validado.params.id)),
};

const redesSociales = {
  listar: async (_req, res) => res.json(await redSocialService.listar()),
  crear: async (req, res) => res.status(201).json(await redSocialService.crear(req.validado.body)),
  actualizar: async (req, res) => res.json(await redSocialService.actualizar(req.validado.params.id, req.validado.body)),
  eliminar: async (req, res) => res.json(await redSocialService.eliminar(req.validado.params.id)),
};

const perfilesSociales = {
  listar: async (_req, res) => res.json(await perfilSocialService.listar()),
  listarPorUsuario: async (req, res) =>
    res.json(await perfilSocialService.listarPorUsuario(req.validado.params.usuarioId)),
  crear: async (req, res) => res.status(201).json(await perfilSocialService.crear(req.validado.body)),
  actualizar: async (req, res) => {
    const { redSocialId, usuarioId } = req.validado.params;
    res.json(await perfilSocialService.actualizar(redSocialId, usuarioId, req.validado.body));
  },
  eliminar: async (req, res) => {
    const { redSocialId, usuarioId } = req.validado.params;
    res.json(await perfilSocialService.eliminar(redSocialId, usuarioId));
  },
};

module.exports = { personas, telefonos, redesSociales, perfilesSociales };
