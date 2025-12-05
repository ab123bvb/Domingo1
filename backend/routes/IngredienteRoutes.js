const express = require('express');
const router = express.Router();
const ingredienteController = require('../controllers/ingredienteController'); 


// PRIMERO las rutas específicas
router.get('/listar', ingredienteController.listar); 
router.get('/extras', ingredienteController.listarExtras); 

// Rutas de Stock (si son GET)
router.get('/stock/listar', ingredienteController.listarStock);

router.get('/:id', ingredienteController.obtener);


// --- RUTAS POST ---
router.post('/registrar', ingredienteController.registrar); 
router.post('/stock/asignar', ingredienteController.asignarStock);

// --- RUTAS PUT ---
router.put('/:id', ingredienteController.editar); 
router.put('/estado/:id', ingredienteController.cambiarEstado);

module.exports = router;