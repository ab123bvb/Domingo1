const express = require('express');
const router = express.Router();
const PromocionController = require('../controllers/PromocionController');
const upload = require('../config/multerGlobal'); 

router.get('/listar', PromocionController.listar);
router.post('/crear', upload.single('imagen'), PromocionController.crear);
router.get('/:id', PromocionController.obtenerUno);
router.put('/actualizar/:id', upload.single('imagen'), PromocionController.actualizar);
module.exports = router;