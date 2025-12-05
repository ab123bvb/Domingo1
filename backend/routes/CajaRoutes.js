const express = require('express');
const router = express.Router();
const CajaController = require('../controllers/CajaController');

router.get('/resumen/:id_local', CajaController.obtenerResumen);
router.post('/cerrar', CajaController.cerrarCaja);
router.get('/historial/:id_local', CajaController.listarHistorial);

module.exports = router;