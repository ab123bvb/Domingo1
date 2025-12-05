const express = require('express');
const router = express.Router();
const RefrescoController = require('../controllers/RefrescoController');

// IMPORTANTE: Usamos el Multer NUEVO
const upload = require('../config/multerGlobal'); 

router.get('/listar', RefrescoController.listar);

// En el post, usamos 'upload.single' para procesar la imagen
router.post('/crear', upload.single('imagen'), RefrescoController.crear);

router.get('/:id', RefrescoController.obtenerUno); // Para cargar datos en el modal
router.put('/actualizar/:id', upload.single('imagen'), RefrescoController.actualizar);
module.exports = router;