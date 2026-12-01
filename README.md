# srv-reportes

Microservicio de reportes: `GET /api/reportes/personas` genera un PDF con las personas activas, sus teléfonos y perfiles sociales. Los datos se piden por HTTPS a `srv-gestion` reenviando el token del usuario; este servicio no tiene base de datos.

## Paquete para el PDF

Se usa **[pdfkit](https://www.npmjs.com/package/pdfkit)**, declarado en `dependencies`:

```bash
npm install pdfkit
```

## Ejecutar

```bash
npm install
cp .env.example .env   # JWT_SECRET y GESTION_URL
npm start              # puerto 3002 por defecto
```

Despliegue en Render: Web Service con la rama `srv-reportes`, build `npm install`, start `npm start`.
La documentación completa está en el README de la rama `main`.
