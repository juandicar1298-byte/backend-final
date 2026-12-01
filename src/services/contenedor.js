'use strict';

const env = require('../config/env');
const { ClienteGestionHttp } = require('../clients/ClienteGestion');
const { ConTiempoLimite, ConReintentos, ConRegistroDeTiempos } = require('../clients/decoradores');
const GeneradorPdfPersonas = require('../reportes/GeneradorPdfPersonas');
const ReporteFacade = require('./ReporteFacade');

// Composición: el cliente HTTP envuelto en los decoradores, y la fachada que lo usa.
const clienteGestion = new ConRegistroDeTiempos(
  new ConReintentos(new ConTiempoLimite(new ClienteGestionHttp(env.GESTION_URL), env.GESTION_TIMEOUT_MS), {
    intentos: env.GESTION_INTENTOS,
    esperaMs: env.GESTION_ESPERA_REINTENTO_MS,
  }),
);

const reporteFacade = new ReporteFacade({ clienteGestion, generadorPdf: new GeneradorPdfPersonas() });

module.exports = { reporteFacade };
