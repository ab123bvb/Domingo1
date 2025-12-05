const express = require('express');
const router = express.Router();
const adminController = require('../controllers/AdminController');

// ============================================================
//   RUTAS DE ADMINISTRADOR
// ============================================================

// Registrar nuevo administrador
router.post('/registrar_administrador', adminController.registrarAdmin);

// Obtener lista de locales disponibles
router.get('/locales', adminController.obtenerLocales);

//Registro de local
router.post('/registrar_local', adminController.registrarLocal);


module.exports = router;
