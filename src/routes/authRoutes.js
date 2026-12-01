'use strict';

const { Router } = require('express');
const autenticar = require('../middleware/autenticar');
const { validar } = require('../validation/validador');
const esquemas = require('../validation/esquemas');
const auth = require('../controllers/authController');
const oauth = require('../controllers/oauthController');

const router = Router();

// Correo y contraseña
router.post('/registro', validar(esquemas.registro), auth.registrar);
router.post('/verificar', validar(esquemas.verificar), auth.verificar);
router.post('/reenviar-verificacion', validar(esquemas.reenviar), auth.reenviarVerificacion);
router.post('/login', validar(esquemas.login), auth.login);

// OAuth 2.0
router.get('/google', oauth.iniciar('google'));
router.get('/google/callback', oauth.callback('google'));
router.get('/facebook', oauth.iniciar('facebook'));
router.get('/facebook/callback', oauth.callback('facebook'));
router.post('/oauth/token', validar(esquemas.oauthToken), oauth.canjearCodigo);
router.get('/oauth/resultado', oauth.resultado);

// Sesión
router.get('/perfil', autenticar, auth.perfil);

module.exports = router;
