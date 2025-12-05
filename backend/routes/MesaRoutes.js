const express = require('express');
const router = express.Router();
const MesaController = require('../controllers/MesaController');

router.get('/listar', MesaController.listar);
router.post('/guardar', MesaController.guardar); // Sirve para crear y editar
router.delete('/eliminar/:id', MesaController.eliminar);
router.get('/:id', MesaController.obtenerUno);

module.exports = router;