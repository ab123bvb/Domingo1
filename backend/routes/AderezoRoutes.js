const express = require('express');
const router = express.Router();
const AderezoController = require('../controllers/AderezoController');
const upload = require('../config/multerGlobal'); 

router.get('/listar', AderezoController.listar);
router.post('/crear', upload.single('imagen'), AderezoController.crear);
router.get('/:id', AderezoController.obtenerUno);
router.put('/actualizar/:id', upload.single('imagen'), AderezoController.actualizar);
module.exports = router;