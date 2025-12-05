const DeliveryModel = require('../models/DeliveryModel');
// IMPORTACIONES NUEVAS NECESARIAS
const PedidoModel = require('../models/PedidoModel'); 
const { getIO } = require('../config/socket'); 

// ============================================================
//   Registrar nuevo Delivery (Tu código original)
// ============================================================
exports.registrarDelivery = async (req, res) => {
  const { id_local, rut, nombre, apellido, direccion, email, password } = req.body;

  if (!id_local || !rut || !nombre || !apellido || !direccion || !email || !password) {
    return res.status(400).json({ success: false, message: 'Faltan campos obligatorios.' });
  }

  try {
    const existeRut = await DeliveryModel.existeDeliveryRut(rut);
    if (existeRut) return res.status(400).json({ success: false, message: 'RUT ya registrado.' });

    const existeEmail = await DeliveryModel.existeDeliveryEmail(email);
    if (existeEmail) return res.status(400).json({ success: false, message: 'Email ya registrado.' });

    const id = await DeliveryModel.crearDelivery(id_local, rut, nombre, apellido, direccion, email, password);

    res.json({ success: true, message: 'Delivery registrado correctamente', id });
  } catch (error) {
    console.error('Error al registrar delivery:', error);
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

// ============================================================
//   Funciones Auxiliares (Tu código original)
// ============================================================
exports.obtenerLocales = async (req, res) => {
  try {
    const locales = await DeliveryModel.obtenerLocales();
    res.json({ success: true, locales });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error al obtener los locales' });
  }
};

exports.listarDisponibles = async (req, res) => {
    try {
        const deliverys = await DeliveryModel.listarDisponibles();
        res.json({ success: true, deliverys });
    } catch (error) {
        res.status(500).json({ success: false, message: "Error al buscar repartidores" });
    }
};

// ============================================================
//   NUEVAS FUNCIONES (PANEL REPARTIDOR)
// ============================================================

// 1. Cambiar Estado (Disponible / Inactivo)
exports.toggleEstado = async (req, res) => {
    const { id_delivery, estado } = req.body; 
    
    try {
        const actualizado = await DeliveryModel.cambiarEstadoReparto(id_delivery, estado);
        
        if (actualizado) {
            res.json({ success: true, message: `Estado actualizado a: ${estado}` });
        } else {
            // Si llega aquí, es porque el ID no existe o no se envió bien
            res.status(400).json({ success: false, message: "No se pudo actualizar (ID incorrecto)." });
        }

    } catch (error) {
        console.error("Error cambiando estado:", error);
        res.status(500).json({ success: false, message: "Error al cambiar estado" });
    }
};
// 2. Obtener mis pedidos activos
exports.getMisPedidos = async (req, res) => {
    const { id } = req.params; 
    try {
        const pedidos = await DeliveryModel.obtenerMisPedidos(id);
        res.json({ success: true, pedidos });
    } catch (error) {
        console.error("Error obteniendo pedidos:", error);
        res.status(500).json({ success: false, message: "Error cargando pedidos" });
    }
};

// 3. Avanzar pedido (En camino -> Entregado)
exports.avanzarPedido = async (req, res) => {
    const { id_pedido, nuevo_estado, id_delivery } = req.body;
    
    try {
        // A. Si es Entregado, usamos la lógica de finalización
        if (nuevo_estado === 'Entregado') {
            await DeliveryModel.finalizarEntrega(id_pedido, id_delivery);
        } else {
            // B. Si es solo cambio de estado (ej: En camino)
            await PedidoModel.actualizarEstado(id_pedido, nuevo_estado);
        }

        // C. Notificar por Socket
        try {
            const io = getIO();
            io.emit('actualizacion_pedido', { id: id_pedido, estado: nuevo_estado });
        } catch (socketError) { console.warn("Socket no enviado"); }

        res.json({ success: true, message: "Pedido actualizado" });

    } catch (error) {
        console.error("Error avanzando pedido:", error);
        res.status(500).json({ success: false, message: "Error al actualizar" });
    }
};

// Obtener estado (GET)
exports.getEstado = async (req, res) => {
    const { id } = req.params;
    try {
        const delivery = await DeliveryModel.obtenerEstadoActual(id);
        if (!delivery) return res.status(404).json({ success: false, message: "Delivery no encontrado" });
        
        res.json({ success: true, estado: delivery.estado_reparto });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al obtener estado" });
    }
};