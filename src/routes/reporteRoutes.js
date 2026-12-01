'use strict';

const { Router } = require('express');
const autenticar = require('../middleware/autenticar');
const { reportePersonas } = require('../controllers/reporteController');

const router = Router();

router.get('/personas', autenticar, reportePersonas);

module.exports = router;
