const express = require('express');
const router = express.Router();
const CatalogoController = require('../controllers/CatalogoController');

// Ruta para obtener todo mezclado (Comidas, Refrescos, Aderezos, Promociones)
router.get('/listar', CatalogoController.obtenerTodo);

module.exports = router;