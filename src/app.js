'use strict';

const express = require('express');
const cors = require('cors');
const env = require('./config/env');
const reporteRoutes = require('./routes/reporteRoutes');
const { manejadorErrores, rutaNoEncontrada } = require('./middleware/manejadorErrores');

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);

const origenes = env.CORS_ORIGINS === '*' ? '*' : env.CORS_ORIGINS.split(',').map((o) => o.trim());
app.use(cors({ origin: origenes, allowedHeaders: ['Content-Type', 'Authorization'] }));
app.use(express.json({ limit: '100kb' }));

app.get('/', (_req, res) => {
  res.json({ servicio: 'srv-reportes', estado: 'activo', fecha: new Date().toISOString() });
});

app.use('/api/reportes', reporteRoutes);

app.use(rutaNoEncontrada);
app.use(manejadorErrores);

module.exports = app;
