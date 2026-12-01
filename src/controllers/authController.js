'use strict';

const authService = require('../services/authService');
const verificacionService = require('../services/verificacionService');

// Los controladores solo traducen HTTP <-> servicio. Sin SQL ni reglas de negocio.

async function registrar(req, res) {
  const resultado = await authService.registrar(req.validado.body);
  res.status(201).json(resultado);
}

async function verificar(req, res) {
  res.json(await verificacionService.verificar(req.validado.body));
}

async function reenviarVerificacion(req, res) {
  res.json(await verificacionService.reenviar(req.validado.body));
}

async function login(req, res) {
  res.json(await authService.login(req.validado.body));
}

async function perfil(req, res) {
  res.json(await authService.perfil(req.cuenta.id));
}

module.exports = { registrar, verificar, reenviarVerificacion, login, perfil };
