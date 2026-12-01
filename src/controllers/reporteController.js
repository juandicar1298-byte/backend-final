'use strict';

const { reporteFacade } = require('../services/contenedor');

/** GET /api/reportes/personas -> descarga del PDF */
async function reportePersonas(req, res) {
  const { pdf, nombreArchivo } = await reporteFacade.generarReportePersonas({
    token: req.token,
    correo: req.cuenta.correo,
  });

  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `attachment; filename="${nombreArchivo}"`,
    'Content-Length': pdf.length,
    'Cache-Control': 'no-store',
  });
  res.end(pdf);
}

module.exports = { reportePersonas };
