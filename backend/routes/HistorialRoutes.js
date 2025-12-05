const express = require('express');
const router = express.Router();
const HistorialController = require('../controllers/HistorialController');

router.get('/listar', HistorialController.listarActividad);

module.exports = router;