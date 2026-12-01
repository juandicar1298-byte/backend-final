'use strict';

const express = require('express');
const cors = require('cors');
const env = require('./config/env');
const authRoutes = require('./routes/authRoutes');
const { manejadorErrores, rutaNoEncontrada } = require('./middleware/manejadorErrores');

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);

const origenes = env.CORS_ORIGINS === '*' ? '*' : env.CORS_ORIGINS.split(',').map((o) => o.trim());
app.use(cors({ origin: origenes, allowedHeaders: ['Content-Type', 'Authorization'] }));
app.use(express.json({ limit: '100kb' }));

app.get('/', (_req, res) => {
  res.json({ servicio: 'srv-autenticacion', estado: 'activo', fecha: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);

app.use(rutaNoEncontrada);
app.use(manejadorErrores);

module.exports = app;
