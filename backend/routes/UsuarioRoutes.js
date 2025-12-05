const express = require('express');
const router = express.Router();
const usuarioController = require('../controllers/UsuarioController');

// Ruta para registrar usuario
router.post('/registrar_usuario', usuarioController.registrarUsuario);

module.exports = router;
