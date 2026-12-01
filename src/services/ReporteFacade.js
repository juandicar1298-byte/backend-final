'use strict';

const AppError = require('../errors/AppError');

const fechaArchivo = (fecha) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(fecha); // AAAA-MM-DD

const lista = (valor) => (Array.isArray(valor) ? valor : []);

/** Normaliza lo que llega de gestión para que el generador no dependa de su formato exacto. */
function normalizarPersona(p) {
  return {
    nombreCompleto: p.nombreCompleto || [p.nombres, p.apellidos].filter(Boolean).join(' ') || 'Sin nombre',
    fechaNacimiento: p.fechaNacimiento,
    edad: p.edad,
    ciudad: p.ciudad,
    telefonos: lista(p.telefonos).map((t) => ({ numero: t.numero, tipo: t.tipo, activo: t.activo !== false })),
    perfilesSociales: lista(p.perfilesSociales).map((s) => ({ redSocial: s.redSocial || 'Red social', urlPerfil: s.urlPerfil })),
  };
}

/**
 * PATRÓN FACADE
 * -------------
 * generarReportePersonas() es la única puerta de entrada para el controlador.
 * Esconde los pasos: pedir datos a gestión (con tiempo límite y reintentos),
 * normalizarlos, ordenarlos, generar el PDF y armar el nombre del archivo.
 */
class ReporteFacade {
  #clienteGestion;
  #generadorPdf;

  constructor({ clienteGestion, generadorPdf }) {
    this.#clienteGestion = clienteGestion;
    this.#generadorPdf = generadorPdf;
  }

  async generarReportePersonas({ token, correo }) {
    const datos = await this.#clienteGestion.obtenerPersonas(token);

    const personas = datos
      .map(normalizarPersona)
      .sort((a, b) => a.nombreCompleto.localeCompare(b.nombreCompleto, 'es'));

    const generadoEn = new Date();
    let pdf;
    try {
      pdf = await this.#generadorPdf.generar({ personas, solicitadoPor: correo, generadoEn });
    } catch (err) {
      console.error('[PDF] Error al generar el reporte:', err);
      throw new AppError(500, 'No fue posible generar el PDF del reporte');
    }

    return { pdf, nombreArchivo: `reporte_personas_${fechaArchivo(generadoEn)}.pdf` };
  }
}

module.exports = ReporteFacade;
