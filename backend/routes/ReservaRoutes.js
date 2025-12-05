const express = require('express');
const router = express.Router();
const ReservaController = require('../controllers/ReservaController');

router.post('/disponibilidad', ReservaController.buscarDisponibilidad);
router.post('/crear', ReservaController.crear);
router.get('/usuario/:id_usuario', ReservaController.misReservas);
router.put('/estado', ReservaController.cambiarEstado);
router.get('/listar_admin', ReservaController.listarAdmin); 
module.exports = router;