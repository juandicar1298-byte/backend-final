# srv-gestion

Microservicio de gestión de personal: CRUD de personas (borrado lógico y edad calculada), teléfonos, redes sociales y perfiles sociales. Todas las rutas exigen `Authorization: Bearer <token>` emitido por `srv-autenticacion`.

```bash
npm install
cp .env.example .env   # completar valores
npm start              # puerto 3000 por defecto
```

Despliegue en Render: Web Service con la rama `srv-gestion`, build `npm install`, start `npm start`.
La documentación completa está en el README de la rama `main`.
