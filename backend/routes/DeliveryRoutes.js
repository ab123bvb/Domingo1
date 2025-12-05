const express = require('express');
const router = express.Router();
const DeliveryController = require('../controllers/DeliveryController');

// --- Gestión Admin ---
router.post('/registrar', DeliveryController.registrarDelivery);
router.get('/locales', DeliveryController.obtenerLocales); // La tenías en tu código
router.get('/disponibles', DeliveryController.listarDisponibles);

// --- Panel Repartidor (APP) ---
router.post('/estado', DeliveryController.toggleEstado);
router.get('/pedidos/:id', DeliveryController.getMisPedidos);
router.put('/pedido/avanzar', DeliveryController.avanzarPedido);
router.get('/estado/:id', DeliveryController.getEstado); 
module.exports = router;