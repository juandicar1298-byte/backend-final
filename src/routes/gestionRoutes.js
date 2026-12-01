'use strict';

const { Router } = require('express');
const autenticar = require('../middleware/autenticar');
const { validar } = require('../validation/validador');
const e = require('../validation/esquemas');
const { personas, telefonos, redesSociales, perfilesSociales } = require('../controllers/gestionControllers');

const router = Router();

// Todas las rutas de gestión exigen un JWT válido (correo, Google o Facebook).
router.use(autenticar);

const id = validar(e.paramId, 'params');
const usuarioId = validar(e.paramUsuarioId, 'params');
const perfilParams = validar(e.paramPerfil, 'params');

// Personas
router.get('/usuarios', personas.listar);
router.get('/usuarios/:id', id, personas.obtener);
router.post('/usuarios', validar(e.persona), personas.crear);
router.put('/usuarios/:id', id, validar(e.persona), personas.actualizar);
router.delete('/usuarios/:id', id, personas.eliminar);

// Teléfonos
router.get('/telefonos', telefonos.listar);
router.get('/telefonos/usuario/:usuarioId', usuarioId, telefonos.listarPorUsuario);
router.post('/telefonos', validar(e.telefono), telefonos.crear);
router.put('/telefonos/:id', id, validar(e.telefono), telefonos.actualizar);
router.delete('/telefonos/:id', id, telefonos.eliminar);

// Redes sociales
router.get('/redes-sociales', redesSociales.listar);
router.post('/redes-sociales', validar(e.redSocial), redesSociales.crear);
router.put('/redes-sociales/:id', id, validar(e.redSocial), redesSociales.actualizar);
router.delete('/redes-sociales/:id', id, redesSociales.eliminar);

// Perfiles sociales
router.get('/perfiles-sociales', perfilesSociales.listar);
router.get('/perfiles-sociales/usuario/:usuarioId', usuarioId, perfilesSociales.listarPorUsuario);
router.post('/perfiles-sociales', validar(e.perfilSocial), perfilesSociales.crear);
router.put(
  '/perfiles-sociales/:redSocialId/:usuarioId',
  perfilParams,
  validar(e.perfilSocialActualizar),
  perfilesSociales.actualizar,
);
router.delete('/perfiles-sociales/:redSocialId/:usuarioId', perfilParams, perfilesSociales.eliminar);

module.exports = router;
