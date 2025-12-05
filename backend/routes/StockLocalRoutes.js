const express = require('express');
const router = express.Router();
const stockLocalController = require('../controllers/StockLocalController');

router.post('/asignar', stockLocalController.asignarStock);
router.get('/listar', stockLocalController.listarStockPorLocal);

module.exports = router;
