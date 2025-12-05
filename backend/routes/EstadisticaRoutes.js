const express = require('express');
const router = express.Router();
const EstadisticaController = require('../controllers/EstadisticaController');

router.get('/dashboard', EstadisticaController.obtenerDashboard);

module.exports = router;