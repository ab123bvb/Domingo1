const express = require('express');
const router = express.Router();
const recuperarController = require('../controllers/RecuperarController');

// Verificar RUT + correo
router.post('/recuperar/verificar', recuperarController.verificarRutCorreo);

// Actualizar contraseña con rol elegido
router.post('/recuperar/actualizar', recuperarController.actualizarContrasena);

module.exports = router;
