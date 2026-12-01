'use strict';

/**
 * PATRÓN ADAPTER
 * --------------
 * Google y Facebook devuelven el perfil con formatos distintos
 * (sub/email_verified vs id/email opcional). Cada adaptador lo convierte
 * a un único formato interno, PerfilOAuth, que es lo único que conoce
 * el servicio de OAuth:
 *   { proveedor, proveedorUsuarioId, correo, nombre }
 */

class PerfilOAuth {
  constructor({ proveedor, proveedorUsuarioId, correo, nombre }) {
    this.proveedor = proveedor;
    this.proveedorUsuarioId = String(proveedorUsuarioId);
    this.correo = correo ? String(correo).trim().toLowerCase() : null;
    this.nombre = (nombre && String(nombre).trim().slice(0, 100)) || (this.correo ? this.correo.split('@')[0] : 'Usuario');
  }
}

class AdaptadorPerfilGoogle {
  /** @param {{sub: string, email?: string, email_verified?: boolean, name?: string}} datos */
  adaptar(datos) {
    return new PerfilOAuth({
      proveedor: 'google',
      proveedorUsuarioId: datos.sub,
      // Un correo que Google no ha verificado no se acepta para vincular cuentas.
      correo: datos.email_verified === false ? null : datos.email,
      nombre: datos.name || [datos.given_name, datos.family_name].filter(Boolean).join(' '),
    });
  }
}

class AdaptadorPerfilFacebook {
  /** @param {{id: string, email?: string, name?: string}} datos */
  adaptar(datos) {
    return new PerfilOAuth({
      proveedor: 'facebook',
      proveedorUsuarioId: datos.id,
      correo: datos.email || null, // Facebook puede no entregar correo
      nombre: datos.name,
    });
  }
}

module.exports = { PerfilOAuth, AdaptadorPerfilGoogle, AdaptadorPerfilFacebook };
