const express = require('express');
const router = express.Router();

const ComidaController = require('../controllers/ComidaController');
const upload = require('../config/multerComida');

// Registrar comida con imagen
router.post('/registrar', upload.single("imagen"), ComidaController.registrarComida);

// Listar todas
router.get('/listar', ComidaController.listarComidas);

// Obtener por ID
router.get('/:id', ComidaController.obtenerComidaPorId);

// Actualizar (con o sin imagen)
router.put('/actualizar/:id', upload.single("imagen"), ComidaController.actualizarComida);

// Cambiar estado
router.put('/estado/:id', ComidaController.cambiarEstado);

router.post('/receta/guardar', ComidaController.guardarReceta);
router.get('/receta/:id', ComidaController.obtenerReceta);

module.exports = router;
