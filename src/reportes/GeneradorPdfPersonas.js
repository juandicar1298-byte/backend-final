'use strict';

const PDFDocument = require('pdfkit');

const ZONA = 'America/Bogota';
const COLOR_TEXTO = '#1f2937';
const COLOR_SUAVE = '#6b7280';
const COLOR_LINEA = '#d1d5db';
const COLOR_TITULO = '#0f3d6e';

/** 'AAAA-MM-DD' -> 'DD/MM/AAAA' */
const fechaCorta = (iso) => (typeof iso === 'string' && /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(0, 10).split('-').reverse().join('/') : 'Sin dato');

const fechaHoraLarga = (fecha) =>
  new Intl.DateTimeFormat('es-CO', { timeZone: ZONA, dateStyle: 'long', timeStyle: 'short' }).format(fecha);

/**
 * Genera el PDF del reporte de personas con el paquete npm "pdfkit".
 * Devuelve un Buffer: el PDF se arma completo en memoria antes de responder,
 * así nunca se envía un PDF a medias ni se guardan archivos en el servidor.
 */
class GeneradorPdfPersonas {
  /**
   * @param {{ personas: object[], solicitadoPor: string, generadoEn: Date }} datos
   * @returns {Promise<Buffer>}
   */
  generar(datos) {
    return new Promise((resolver, rechazar) => {
      const doc = new PDFDocument({
        size: 'LETTER',
        margins: { top: 56, bottom: 60, left: 56, right: 56 },
        bufferPages: true, // necesario para escribir "Página X de Y" al final
        info: { Title: 'Reporte de personas', Author: 'srv-reportes', Subject: 'Gestión de personal' },
      });

      const partes = [];
      doc.on('data', (parte) => partes.push(parte));
      doc.on('end', () => resolver(Buffer.concat(partes)));
      doc.on('error', rechazar);

      try {
        this.#encabezado(doc, datos);
        if (datos.personas.length === 0) {
          doc.moveDown(2).font('Helvetica-Oblique').fontSize(12).fillColor(COLOR_SUAVE)
            .text('No hay personas activas registradas en el sistema.', { align: 'center' });
        } else {
          datos.personas.forEach((persona, i) => this.#persona(doc, persona, i + 1));
        }
        this.#numerarPaginas(doc);
        doc.end();
      } catch (err) {
        rechazar(err);
      }
    });
  }

  #ancho(doc) {
    return doc.page.width - doc.page.margins.left - doc.page.margins.right;
  }

  /** Si no cabe el bloque, pasa a una página nueva (evita títulos huérfanos al pie). */
  #asegurarEspacio(doc, alto) {
    if (doc.y + alto > doc.page.height - doc.page.margins.bottom) doc.addPage();
  }

  #linea(doc) {
    const x = doc.page.margins.left;
    doc.moveTo(x, doc.y).lineTo(x + this.#ancho(doc), doc.y).lineWidth(0.7).strokeColor(COLOR_LINEA).stroke();
  }

  #encabezado(doc, { personas, solicitadoPor, generadoEn }) {
    doc.font('Helvetica-Bold').fontSize(20).fillColor(COLOR_TITULO).text('Reporte de personas');
    doc.moveDown(0.2).font('Helvetica').fontSize(10).fillColor(COLOR_SUAVE)
      .text('Gestión de personal — personas activas con teléfonos y perfiles sociales');
    doc.moveDown(0.8).fontSize(10.5).fillColor(COLOR_TEXTO);

    const fila = (etiqueta, valor) => {
      doc.font('Helvetica-Bold').text(`${etiqueta}: `, { continued: true }).font('Helvetica').text(valor);
    };
    fila('Fecha y hora de generación', `${fechaHoraLarga(generadoEn)} (hora de Colombia)`);
    fila('Solicitado por', solicitadoPor);
    fila('Total de personas', String(personas.length));

    doc.moveDown(0.6);
    this.#linea(doc);
    doc.moveDown(0.8);
  }

  #persona(doc, persona, numero) {
    this.#asegurarEspacio(doc, 110);
    const x = doc.page.margins.left;
    const ancho = this.#ancho(doc);

    doc.font('Helvetica-Bold').fontSize(13).fillColor(COLOR_TITULO).text(`${numero}. ${persona.nombreCompleto}`, x, doc.y, { width: ancho });
    doc.moveDown(0.25).font('Helvetica').fontSize(10).fillColor(COLOR_TEXTO);

    const edad = Number.isInteger(persona.edad) ? `${persona.edad} años` : 'Sin dato';
    doc.text(`Fecha de nacimiento: ${fechaCorta(persona.fechaNacimiento)}     Edad: ${edad}     Ciudad: ${persona.ciudad || 'Sin dato'}`, { width: ancho });

    // Teléfonos
    this.#asegurarEspacio(doc, 36);
    doc.moveDown(0.4).font('Helvetica-Bold').text('Teléfonos', { width: ancho });
    doc.font('Helvetica');
    if (!persona.telefonos.length) {
      doc.fillColor(COLOR_SUAVE).text('Sin registros', x + 12, doc.y, { width: ancho - 12 }).fillColor(COLOR_TEXTO);
    } else {
      for (const tel of persona.telefonos) {
        doc.text(`•  ${tel.numero}  ·  ${tel.tipo}  ·  ${tel.activo ? 'Activo' : 'Inactivo'}`, x + 12, doc.y, { width: ancho - 12 });
      }
    }

    // Perfiles sociales
    this.#asegurarEspacio(doc, 36);
    doc.moveDown(0.4).font('Helvetica-Bold').text('Perfiles sociales', x, doc.y, { width: ancho });
    doc.font('Helvetica');
    if (!persona.perfilesSociales.length) {
      doc.fillColor(COLOR_SUAVE).text('Sin registros', x + 12, doc.y, { width: ancho - 12 }).fillColor(COLOR_TEXTO);
    } else {
      for (const perfil of persona.perfilesSociales) {
        doc.font('Helvetica-Bold').text(`•  ${perfil.redSocial}: `, x + 12, doc.y, { width: ancho - 12, continued: true })
          .font('Helvetica').fillColor('#1d4ed8').text(perfil.urlPerfil, { link: perfil.urlPerfil, underline: false })
          .fillColor(COLOR_TEXTO);
      }
    }

    doc.x = x;
    doc.moveDown(0.8);
    this.#linea(doc);
    doc.moveDown(0.8);
  }

  #numerarPaginas(doc) {
    const { start, count } = doc.bufferedPageRange();
    for (let i = start; i < start + count; i += 1) {
      doc.switchToPage(i);
      // Se quita temporalmente el margen inferior para que pdfkit no cree otra página al escribir en el pie
      const margenInferior = doc.page.margins.bottom;
      doc.page.margins.bottom = 0;
      doc.font('Helvetica').fontSize(9).fillColor(COLOR_SUAVE)
        .text(`Página ${i - start + 1} de ${count}`, doc.page.margins.left, doc.page.height - 38, {
          width: this.#ancho(doc),
          align: 'center',
          lineBreak: false,
        });
      doc.page.margins.bottom = margenInferior;
    }
  }
}

module.exports = GeneradorPdfPersonas;
