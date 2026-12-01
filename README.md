# srv-autenticacion

Microservicio de autenticación: registro con verificación de correo (EmailJS), login con correo y contraseña, OAuth 2.0 con Google y Facebook, y emisión del JWT (HS256).

```bash
npm install
cp .env.example .env   # completar valores
npm start              # puerto 3001 por defecto
```

Despliegue en Render: Web Service con la rama `srv-autenticacion`, build `npm install`, start `npm start`.
La documentación completa (endpoints, variables, patrones y configuración de Google/Facebook/EmailJS) está en el README de la rama `main`.
