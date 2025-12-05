const express = require('express');
const router = express.Router();
const LocalController = require('../controllers/LocalController');

// Listar
router.get('/listar', LocalController.listarLocales);

// Registrar (NUEVA RUTA)
router.post('/registrar', LocalController.registrarLocal);

module.exports = router;