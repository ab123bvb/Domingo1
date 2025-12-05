const express = require('express');
const router = express.Router();
const PedidoController = require('../controllers/PedidoController');

// ==========================================
//   RUTAS DEL CLIENTE WEB
// ==========================================
router.post('/crear', PedidoController.crearPedidoWeb);       // Crear pedido inicial
router.post('/cancelar', PedidoController.cancelarPedidoWeb); // Cancelar (Temporizador)

router.put('/confirmar', PedidoController.confirmarPedidoCliente); // Confirmación manual del cliente

router.get('/usuario/:id_usuario', PedidoController.misPedidos); // Historial

// ==========================================
//   RUTAS DE GESTIÓN (ADMIN / DELIVERY)
// ==========================================
router.put('/estado', PedidoController.cambiarEstadoPedido);  // Cambiar estado (Cocina, Listo, Entregado)
router.put('/asignar', PedidoController.asignarDelivery);     // Asignar repartidor

// ==========================================
//   RUTAS DE PANELES ADMIN
// ==========================================
router.get('/listar', PedidoController.listarPedidosAdmin);   // Tabla Pedidos Activos
router.get('/reservas', PedidoController.listarReservasAdmin);// Tabla Reservas
router.get('/ventas', PedidoController.listarVentas);         // Historial Ventas
router.get('/pedidos/:idPedido/boleta', PedidoController.obtenerBoleta);
// ==========================================
//   RUTA DE CAJA 
// ==========================================
router.post('/caja', PedidoController.crearPedidoCaja);       // Venta presencial

router.get('/estado/:id', PedidoController.getEstadoPedido); //Rescatar estado del pedido
module.exports = router;