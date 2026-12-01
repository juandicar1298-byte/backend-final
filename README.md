# Backend de gestión de personal — Microservicios con OAuth 2.0 y reportes PDF

Backend en **Node.js + Express** dividido en tres microservicios independientes (autenticación, gestión de personal y reportes), con base de datos **PostgreSQL en Supabase** y desplegado en **Render**. Está listo para que lo consuma una app de React Native.

- Registro con correo y **verificación por código** enviado con **EmailJS** desde el backend.
- Inicio de sesión con **correo y contraseña**, **Google** y **Facebook** (OAuth 2.0, flujo Authorization Code).
- Sesión con **JWT (HS256)**, el mismo para los tres métodos y validado por cada servicio.
- CRUD de personas, teléfonos, redes sociales y perfiles sociales.
- Reporte **PDF** generado con el paquete npm **`pdfkit`**.

> Proyecto individual: evaluación de backend, SENA, Tecnólogo en Análisis y Desarrollo de Software.

---

## 1. Arquitectura

```mermaid
flowchart LR
    App["App React Native / Postman"]

    subgraph Render
        A["srv-autenticacion<br/>:3001"]
        G["srv-gestion<br/>:3000"]
        R["srv-reportes<br/>:3002"]
    end

    subgraph Supabase["Supabase (PostgreSQL)"]
        SA[("esquema<br/>authentication")]
        SG[("esquema<br/>personal_management")]
    end

    Google["Google OAuth"]
    Facebook["Facebook OAuth"]
    EmailJS["EmailJS"]

    App -- "registro / login / OAuth" --> A
    App -- "Bearer JWT" --> G
    App -- "Bearer JWT" --> R
    A --> SA
    G --> SG
    R -- "HTTPS + mismo JWT<br/>GET /api/usuarios" --> G
    A <--> Google
    A <--> Facebook
    A -- "correo de verificación" --> EmailJS
```

| Microservicio | Rama | Plataforma | URL pública | Datos | Responsabilidad |
|---|---|---|---|---|---|
| Autenticación | `srv-autenticacion` | Render | `https://REEMPLAZAR-autenticacion.onrender.com` | esquema `authentication` | Registro, verificación de correo, login, OAuth, emisión del JWT |
| Gestión de personal | `srv-gestion` | Render | `https://REEMPLAZAR-gestion.onrender.com` | esquema `personal_management` | Personas, teléfonos, redes sociales, perfiles sociales |
| Reportes | `srv-reportes` | Render | `https://REEMPLAZAR-reportes.onrender.com` | sin base de datos | PDF con los datos que entrega gestión por HTTPS |

- Los tres comparten **`JWT_SECRET`**: autenticación firma el token y los otros dos lo verifican por su cuenta (`401` si falta, es falso o expiró).
- Ningún servicio consulta tablas de otro. Reportes **no** se conecta a la base de datos: llama a `GET /api/usuarios` de gestión reenviando el token del usuario.
- Cada servicio está organizado por capas: **rutas → middleware → controladores → services → repositorios (SQL) → dominio**.

### Ramas

| Rama | Contenido | ¿Se despliega? |
|---|---|---|
| `main` | Este README, scripts SQL (`parametrization/`), colección de Postman (`postman/`), evidencias (`docs/`) | No |
| `srv-autenticacion` | Solo el microservicio de autenticación | Sí |
| `srv-gestion` | Solo el microservicio de gestión de personal | Sí |
| `srv-reportes` | Solo el microservicio de reportes | Sí |

Las ramas de servicio no se fusionan entre sí ni con `main`. Cada una tiene en la raíz `package.json`, `.env.example`, `.gitignore` y `src/`.

```
main                         srv-autenticacion / srv-gestion / srv-reportes
├── README.md                ├── package.json
├── parametrization/         ├── .env.example
│   ├── 01_authentication.sql├── .gitignore
│   └── 02_personal_management.sql
├── postman/                 └── src/
│   └── gestion-personal.postman_collection.json
└── docs/                        ├── server.js, app.js
    ├── evidencias/              ├── config/      (env, pool de BD)
    └── reporte_ejemplo.pdf      ├── routes/  controllers/  services/
                                 ├── repositories/  domain/
                                 ├── validation/  middleware/  errors/
                                 └── oauth/ | clients/ + reportes/
```

---

## 2. Tecnología

| | |
|---|---|
| Runtime | Node.js ≥ 20.12 (CommonJS en los tres servicios) |
| Framework | Express 5 |
| Base de datos | PostgreSQL en Supabase, paquete `pg`, consultas siempre parametrizadas (`$1, $2…`) |
| Contraseñas | `bcryptjs` (bcrypt con sal, costo 10) |
| JWT | `jsonwebtoken`, algoritmo HS256 |
| Correo | `@emailjs/nodejs` (solo desde el backend) |
| OAuth 2.0 | Implementado a mano con `fetch` (sin Passport) |
| PDF | **`pdfkit`** |

---

## 3. Base de datos (Supabase)

Un proyecto de Supabase con **dos esquemas**; cada servicio usa solo el suyo. No se crean tablas en `public`.

1. En Supabase → **SQL Editor**, ejecuta [`parametrization/01_authentication.sql`](parametrization/01_authentication.sql) y luego [`parametrization/02_personal_management.sql`](parametrization/02_personal_management.sql). Crean los esquemas, las tablas y datos de ejemplo ficticios.
2. En **Project Settings → Database → Connection string → Session pooler** copia la cadena de conexión (puerto **5432**, usuario `postgres.<ref-del-proyecto>`). La conexión directa del plan gratuito solo usa IPv6 y Render no la alcanza.
3. Esa cadena va en `DATABASE_URL` de `srv-autenticacion` y `srv-gestion`. La conexión usa SSL (`DB_SSL=true`).

| Esquema | Tablas |
|---|---|
| `authentication` | `cuenta`, `identidad_oauth` (Google/Facebook vinculados), `codigo_verificacion` (hash, vencimiento, intentos), `oauth_state`, `codigo_oauth` (código de un solo uso) |
| `personal_management` | `usuario` (personas, `estado` para borrado lógico), `telefono`, `red_social`, `perfil_social` (llave compuesta red + persona) |

Migración desde las clases 10 y 11 (MySQL → PostgreSQL): `AUTO_INCREMENT` → `GENERATED BY DEFAULT AS IDENTITY`, `insertId` → `INSERT … RETURNING`, `ER_DUP_ENTRY` → código `23505` (409), `ER_NO_REFERENCED_ROW_2` / `ER_ROW_IS_REFERENCED_2` → `23503` (400 al insertar, 409 al borrar), identificadores en minúsculas, `url_perfil` ampliada a `VARCHAR(255)`.

---

## 4. Instalación local

Requisitos: Node.js 20.12 o superior, Git y una base de datos de Supabase con los scripts ejecutados.

```bash
git clone <URL-DEL-REPOSITORIO> backend-final
cd backend-final

# Una carpeta por servicio usando git worktree (cada rama en su carpeta)
git worktree add ../srv-autenticacion srv-autenticacion
git worktree add ../srv-gestion srv-gestion
git worktree add ../srv-reportes srv-reportes
```

En cada carpeta de servicio:

```bash
npm install
cp .env.example .env     # y llena los valores
npm start                # o: npm run dev (se reinicia al guardar)
```

Puertos locales: autenticación `3001`, gestión `3000`, reportes `3002`. Cada servicio responde en `GET /` con `{ "servicio": "...", "estado": "activo" }`.

Para probar Google y Facebook en local, el proveedor debe aceptar la URL de retorno: Google acepta `http://localhost`; si Facebook no lo acepta, usa un túnel HTTPS (por ejemplo `ngrok http 3001`) y pon esa URL en `PUBLIC_URL`.

---

## 5. Variables de entorno

Los secretos solo van en `.env` (local) o en el panel de Render. Cada rama trae un `.env.example` sin secretos.

### `srv-autenticacion`

| Variable | Descripción |
|---|---|
| `PORT` | Puerto (Render lo asigna solo) |
| `PUBLIC_URL` | URL pública de este servicio, sin `/` final. Se usa para armar las URLs de retorno de OAuth |
| `DATABASE_URL` | Cadena del *session pooler* de Supabase |
| `DB_SSL` | `true` en Supabase |
| `JWT_SECRET` | Secreto compartido con los otros dos servicios |
| `JWT_EXPIRES_IN` | Duración del token (`1h`, `30m`, `7d`…) |
| `VERIFICACION_MINUTOS` | Vencimiento del código de correo (máximo 15) |
| `VERIFICACION_MAX_INTENTOS` | Intentos por código (máximo 5) |
| `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`, `EMAILJS_PUBLIC_KEY`, `EMAILJS_PRIVATE_KEY` | Credenciales de EmailJS |
| `APP_REDIRECT_URL` | A dónde vuelve el usuario tras Google/Facebook con `?codigo=`. Entrega: `<PUBLIC_URL>/api/auth/oauth/resultado`. Revisión en clase: el enlace profundo de la app (p. ej. `miapp://auth`) |
| `OAUTH_CODIGO_MINUTOS` | Vencimiento del código de un solo uso (máximo 5) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Credenciales OAuth de Google |
| `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET`, `FACEBOOK_GRAPH_VERSION` | Credenciales de la app de Meta |
| `CORS_ORIGINS` | Orígenes permitidos separados por coma, o `*` |

### `srv-gestion`

| Variable | Descripción |
|---|---|
| `PORT`, `CORS_ORIGINS` | Igual que arriba |
| `DATABASE_URL`, `DB_SSL` | Cadena del *session pooler* (mismo proyecto, otro esquema) |
| `JWT_SECRET` | El mismo de autenticación |

### `srv-reportes`

| Variable | Descripción |
|---|---|
| `PORT`, `CORS_ORIGINS` | Igual que arriba |
| `JWT_SECRET` | El mismo de autenticación |
| `GESTION_URL` | URL pública de `srv-gestion`, sin `/` final |
| `GESTION_TIMEOUT_MS` | Tiempo máximo por intento (por defecto 60000, Render gratis tarda ~1 min en despertar) |
| `GESTION_INTENTOS`, `GESTION_ESPERA_REINTENTO_MS` | Reintentos si gestión no responde |

---

## 6. Configuración de proveedores

### EmailJS

1. En [EmailJS](https://dashboard.emailjs.com) crea un **Email Service** (por ejemplo Gmail) → copia el **Service ID**.
2. Crea una **Email Template**:
   - **To Email:** `{{to_email}}`
   - **Subject:** `Tu código de verificación`
   - **Contenido:** `Hola {{to_name}}, tu código de verificación es {{codigo}}. Vence en {{minutos}} minutos.`
   - Copia el **Template ID**.
3. En **Account → General** copia la **Public Key**; en **Account → Security** copia la **Private Key** y **activa** “Allow EmailJS API for non-browser applications” (viene desactivado y sin eso el backend no puede enviar).
4. Prueba con un correo distinto del tuyo para confirmar que llega a cualquier destinatario. El plan gratuito permite 200 envíos al mes.

### Google (Google Cloud Console)

1. **APIs y servicios → Pantalla de consentimiento OAuth**: tipo *Externo*, agrega tu correo como **usuario de prueba**.
2. **Credenciales → Crear credenciales → ID de cliente OAuth → Aplicación web**.
3. **URI de redireccionamiento autorizados:** `https://<srv-autenticacion>.onrender.com/api/auth/google/callback` (y `http://localhost:3001/api/auth/google/callback` para local).
4. Copia el **Client ID** y el **Client Secret** a `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET`.

Scopes que pide el backend: `openid email profile`.

### Facebook (Meta for Developers)

1. Crea una app (caso de uso **Autenticar y solicitar datos a los usuarios con el inicio de sesión con Facebook**).
2. En **Inicio de sesión con Facebook → Configuración → URI de redireccionamiento de OAuth válidos:** `https://<srv-autenticacion>.onrender.com/api/auth/facebook/callback`.
3. En **Casos de uso → Personalizar** agrega el permiso **`email`** (además de `public_profile`).
4. **Configuración de la app → Básica:** copia el **ID de la app** y la **Clave secreta** a `FACEBOOK_APP_ID` y `FACEBOOK_APP_SECRET`.
5. En modo desarrollo solo pueden entrar cuentas con rol en la app (agrégalas en **Roles de la app**).

---

## 7. Despliegue en Render

Para **cada** microservicio:

1. Render → **New → Web Service** → conecta el repositorio.
2. **Branch:** `srv-autenticacion`, `srv-gestion` o `srv-reportes` (uno por servicio).
3. **Runtime:** Node · **Build command:** `npm install` · **Start command:** `npm start` · **Instance type:** Free.
4. En **Environment** agrega las variables de la sección 5 (no subas el `.env`).
5. Despliega y abre la URL: `GET /` debe responder `estado: activo`.

Orden recomendado: primero gestión, luego autenticación (con su `PUBLIC_URL` y las URLs de retorno en Google/Facebook) y por último reportes (con `GESTION_URL` apuntando a gestión).

> Render gratis suspende el servicio tras 15 minutos sin tráfico y tarda cerca de 1 minuto en volver. Antes de probar, abre la URL de los tres servicios. Reportes espera hasta 60 s por intento y reintenta si gestión está despertando.
>
> El `state` de OAuth, los códigos de un solo uso y los intentos de verificación se guardan en la base de datos (no en memoria), y el PDF se genera en memoria y se envía directo (no se guardan archivos en el servidor).

---

## 8. Endpoints

Formato común: JSON (salvo el PDF y las redirecciones OAuth), sesión por `Authorization: Bearer <token>`, y errores con la forma:

```json
{ "error": "mensaje", "detalles": [{ "campo": "correo", "mensaje": "Debe ser un correo válido" }] }
```

### Autenticación (`srv-autenticacion`)

| Método y ruta | Auth | Entrada | Respuestas |
|---|---|---|---|
| `GET /` | — | — | `200` servicio activo |
| `POST /api/auth/registro` | — | `correo`, `password`, `nombre` | `201` cuenta creada y código enviado · `400` · `409` correo existente |
| `POST /api/auth/verificar` | — | `correo`, `codigo` (6 dígitos) | `200` · `400` inválido, usado, vencido o sin intentos |
| `POST /api/auth/reenviar-verificacion` | — | `correo` | `200` (anula el código anterior) · `502` si EmailJS falla |
| `POST /api/auth/login` | — | `correo`, `password` | `200` `{ token, tipo, expiraEn }` · `401` mismo mensaje para correo inexistente o clave errada · `403` cuenta sin verificar |
| `GET /api/auth/google` | — | — | `302` a Google |
| `GET /api/auth/google/callback` | — | `code`, `state` | `302` a `APP_REDIRECT_URL?codigo=…` o `?error=…` |
| `GET /api/auth/facebook` | — | — | `302` a Facebook |
| `GET /api/auth/facebook/callback` | — | `code`, `state` | `302` a `APP_REDIRECT_URL?codigo=…` o `?error=…` |
| `POST /api/auth/oauth/token` | — | `codigo` | `200` `{ token, tipo, expiraEn }` · `401` código inválido, usado o vencido |
| `GET /api/auth/oauth/resultado` | — | `codigo` (query) | `200` muestra el código recibido · `400` si llegó `error` |
| `GET /api/auth/perfil` | JWT | — | `200` datos de la cuenta (sin hash ni secretos) · `401` |

### Gestión de personal (`srv-gestion`) — todas exigen JWT

| Método y ruta | Entrada | Respuestas |
|---|---|---|
| `GET /api/usuarios` | — | `200` personas activas **con teléfonos y perfiles** |
| `GET /api/usuarios/:id` | — | `200` persona con teléfonos y perfiles · `404` |
| `POST /api/usuarios` | `nombres`, `apellidos`, `fechaNacimiento` (AAAA-MM-DD), `ciudad` | `201` · `400` |
| `PUT /api/usuarios/:id` | igual que POST | `200` · `400` · `404` |
| `DELETE /api/usuarios/:id` | — | `200` borrado lógico (`estado = 0`) · `404` |
| `GET /api/telefonos` | — | `200` |
| `GET /api/telefonos/usuario/:usuarioId` | — | `200` · `404` persona inexistente |
| `POST /api/telefonos` | `numero`, `tipo` (Celular, Fijo, Trabajo, Otro), `usuarioId`, `activo` opcional | `201` · `400` (incluye persona inexistente) |
| `PUT /api/telefonos/:id` | igual que POST | `200` · `400` · `404` |
| `DELETE /api/telefonos/:id` | — | `200` · `404` |
| `GET /api/redes-sociales` | — | `200` |
| `POST /api/redes-sociales` | `nombre` | `201` · `400` · `409` nombre repetido |
| `PUT /api/redes-sociales/:id` | `nombre` | `200` · `404` · `409` |
| `DELETE /api/redes-sociales/:id` | — | `200` · `404` · `409` si tiene perfiles asociados |
| `GET /api/perfiles-sociales` | — | `200` |
| `GET /api/perfiles-sociales/usuario/:usuarioId` | — | `200` · `404` |
| `POST /api/perfiles-sociales` | `redSocialId`, `usuarioId`, `urlPerfil` | `201` · `400` · `409` la persona ya tiene perfil en esa red |
| `PUT /api/perfiles-sociales/:redSocialId/:usuarioId` | `urlPerfil` | `200` · `400` · `404` |
| `DELETE /api/perfiles-sociales/:redSocialId/:usuarioId` | — | `200` · `404` |

La **edad** se calcula en el servidor; `edad`, `estado` y la verificación de la cuenta nunca se toman del cliente.

### Reportes (`srv-reportes`)

| Método y ruta | Auth | Respuestas |
|---|---|---|
| `GET /api/reportes/personas` | JWT | `200` PDF con `Content-Type: application/pdf` y `Content-Disposition: attachment; filename="reporte_personas_AAAA-MM-DD.pdf"` · `401` · `502`/`503` JSON si gestión falla o no responde (nunca un PDF incompleto) |

El PDF incluye título, fecha y hora de generación, correo de quien lo pidió, total de personas, y por cada persona activa: nombre completo, fecha de nacimiento, edad, ciudad, teléfonos (número, tipo, activo) y perfiles sociales (red y dirección). Si no hay datos muestra “Sin registros”; si no hay personas, un PDF que lo indica. Paginado “Página X de Y”.

### Flujo OAuth para la app

1. La app abre `GET {auth}/api/auth/google` (o `/facebook`) en el navegador.
2. El usuario entra en el proveedor; el backend valida el `state`, crea o vincula la cuenta (una sola cuenta por correo) y redirige a `APP_REDIRECT_URL?codigo=<código de un solo uso, 5 min>`.
3. La app envía `POST /api/auth/oauth/token { "codigo": "…" }` y recibe el JWT. El JWT nunca viaja en la URL.

---

## 9. Patrones de diseño

| Patrón | Servicio y archivo | Problema que resuelve | Justificación |
|---|---|---|---|
| **Strategy** | `srv-autenticacion` · `src/oauth/EstrategiaOAuth.js`, `EstrategiaGoogle.js`, `EstrategiaFacebook.js` | Google y Facebook tienen URLs, formas de cambiar el código y de pedir el perfil distintas | El servicio OAuth usa una sola interfaz (`urlAutorizacion`, `obtenerPerfil`) y no tiene `if (google) … else …`. Agregar un proveedor no cambia el servicio |
| **Factory Method** | `srv-autenticacion` · `src/oauth/FabricaEstrategiasOAuth.js` | Crear la estrategia correcta a partir del nombre en la ruta y comprobar que tiene credenciales | Centraliza la construcción con sus variables de entorno; el resto del código nunca hace `new EstrategiaGoogle(...)` |
| **Adapter** | `srv-autenticacion` · `src/oauth/adaptadores.js` | Google devuelve `sub`/`email_verified` y Facebook `id`/`email` opcional | Cada adaptador convierte el perfil a `PerfilOAuth { proveedor, proveedorUsuarioId, correo, nombre }`, el único formato que conoce la lógica de vinculación de cuentas |
| **Repository** | los dos servicios con BD · `src/repositories/*.js` | Aislar el SQL de la lógica de negocio | Los servicios trabajan con objetos de dominio; los controladores no tienen SQL y los modelos no conocen `req`/`res` |
| **Singleton** | `srv-autenticacion`, `srv-gestion` · `src/config/database.js` | Un pool por petición agotaría las conexiones del pooler de Supabase | `BaseDatos.obtenerInstancia()` garantiza un solo pool por servicio; el constructor no se puede usar desde fuera |
| **Chain of Responsibility** | los tres servicios · `src/validation/reglas.js` | Validar cada campo con varias reglas en orden (obligatorio → tipo → recorte → longitud → formato) | Cada regla es un eslabón que corta con el primer error o pasa al siguiente; las mismas cadenas se usan en las rutas y en los setters del dominio |
| **Decorator** | `srv-reportes` · `src/clients/decoradores.js` | La llamada a gestión puede tardar (Render dormido) o fallar | `ConTiempoLimite`, `ConReintentos` y `ConRegistroDeTiempos` envuelven al cliente HTTP sin modificarlo y se combinan como capas (`src/services/contenedor.js`) |
| **Facade** | `srv-reportes` · `src/services/ReporteFacade.js` | Generar el reporte implica pedir datos, normalizarlos, ordenarlos, crear el PDF y nombrar el archivo | El controlador solo llama a `generarReportePersonas()` |

---

## 10. Validaciones, encapsulamiento y errores

- **Validación** (`400` con el campo): correo válido, guardado sin espacios y en minúsculas; contraseña de 8+ caracteres con mayúscula, minúscula y número; textos obligatorios y dentro del tamaño de la columna; fecha real y no futura; teléfono de 7 a 15 dígitos con `+` opcional y tipo de la lista; URLs con `http://` o `https://`; identificadores enteros positivos.
- **Encapsulamiento:** clases de dominio (`Cuenta`, `Persona`, `Telefono`, `RedSocial`, `PerfilSocial`) con campos privados `#` y setters que validan. Las respuestas nunca incluyen contraseñas, hashes, códigos ni secretos. Códigos de verificación, `state` y códigos OAuth se guardan como HMAC-SHA256.
- **Errores:** `try/catch` en base de datos, envío de correo, proveedores OAuth, llamadas entre servicios y generación del PDF. Un manejador central por servicio (`src/middleware/manejadorErrores.js`) traduce a códigos HTTP (`400`, `401`, `403`, `404`, `409`, `500`, `502`, `503`); el detalle técnico se registra solo en el servidor.

---

## 11. Reporte PDF — paquete npm

- Paquete: **[`pdfkit`](https://www.npmjs.com/package/pdfkit)**, declarado en `dependencies` del `package.json` de `srv-reportes`.
- Instalación: `npm install pdfkit` (ya incluido; en Render basta con `npm install`).
- Usa las fuentes estándar Helvetica (tildes y eñes correctas) y `bufferPages` para escribir “Página X de Y” al final.

---

## 12. Postman y evidencias

- Colección: [`postman/gestion-personal.postman_collection.json`](postman/gestion-personal.postman_collection.json). Importa y ajusta las variables `auth_url`, `gestion_url` y `reportes_url`. El login y el canje del código OAuth guardan el token en `{{token}}`. Incluye casos correctos y de error.
- Evidencias en [`docs/evidencias/`](docs/evidencias/) y reporte generado por el sistema desplegado en `docs/reporte_ejemplo.pdf`.

| Evidencia | Archivo |
|---|---|
| Despliegue de cada servicio con su rama | `docs/evidencias/01_render_*.png` |
| Registro y correo de verificación recibido | `docs/evidencias/02_registro_correo.png` |
| Ingreso con Google | `docs/evidencias/03_google.png` |
| Ingreso con Facebook | `docs/evidencias/04_facebook.png` |
| Una operación de cada recurso | `docs/evidencias/05_*.png` |
| Errores controlados | `docs/evidencias/06_errores.png` |
| Reporte descargado | `docs/evidencias/07_reporte.png` |
