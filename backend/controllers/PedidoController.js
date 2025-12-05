const PedidoModel = require('../models/PedidoModel');
const { getIO } = require('../config/socket');
const db = require('../config/database'); // Importamos db

// Crear pedido desde la web
exports.crearPedidoWeb = async (req, res) => {
  // 1. Recibir todos los datos
  const { 
      id_usuario, id_local, items, nombre_cliente, 
      telefono_contacto, direccion_entrega, tipo_pedido, 
      metodo_pago, fecha_programada 
  } = req.body;

  // Validaciones básicas
  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ success: false, message: 'El carrito está vacío.' });
  }

  if (!id_local || !nombre_cliente || !tipo_pedido || !metodo_pago) {
    return res.status(400).json({ success: false, message: 'Datos del pedido incompletos.' });
  }

  try {
    // Lógica de pago inicial
    const estado_de_pago = (metodo_pago === 'Webpay') ? 'Pagado' : 'Pendiente';

    // 2. Llamar al Modelo (Guardar en BD)
    const id_pedido = await PedidoModel.crearPedido({
      id_usuario,
      id_local,
      items,
      nombre_cliente,
      telefono_contacto, // <--- Dato del contacto
      direccion_entrega,
      tipo_pedido,
      metodo_pago,
      estado_de_pago,
      fecha_programada,  // <--- Dato de reserva
      estado: 'Pendiente' // Estado inicial para web
    });

    // 3. Notificación en Tiempo Real (Socket)
    try {
        const io = getIO(); 
        
        // Calcular Total Base (Precio * Cantidad)
        let totalNeto = items.reduce((acc, i) => acc + (parseFloat(i.precio) * parseFloat(i.cantidad)), 0);
        
        // Aplicar IVA (19%)
        let totalFinal = Math.round(totalNeto * 1.19); 

        // Sumar Costo Delivery si corresponde (Para que coincida con la BD)
        if (tipo_pedido === 'Domicilio') {
            totalFinal += 1500;
        }

        io.emit('nuevo_pedido', {
          id: id_pedido,
          cliente: nombre_cliente,
          total: totalFinal, // Enviamos el total calculado con IVA + Delivery
          tipo: tipo_pedido,
          metodo_pago: metodo_pago,
          estado_pago: estado_de_pago,
          estado: 'Pendiente'
        });
        
    } catch (socketError) {
        console.warn("No se pudo enviar socket:", socketError.message);
    }

    res.json({ success: true, id_pedido, message: 'Pedido creado exitosamente' });

  } catch (error) {
    console.error('Error creando pedido:', error);
    
    // Manejo de error de stock
    if (error.message && error.message.includes('Stock insuficiente')) {
      return res.status(400).json({ success: false, message: error.message });
    }

    res.status(500).json({ success: false, message: 'Error del servidor al procesar el pedido' });
  }
};

exports.cancelarPedidoWeb = async (req, res) => {
  const { id_pedido } = req.body;

  try {
    const connection = await db.getConnection();
    
    // Consultamos la fecha del pedido
    const [rows] = await connection.query("SELECT fecha, estado FROM pedido WHERE id_pedido = ?", [id_pedido]);
    
    // ¡¡BORRAMOS LA LÍNEA connection.release() AQUÍ!!

    if (rows.length === 0) return res.status(404).json({ success: false, message: "Pedido no encontrado" });

    const pedido = rows[0];

    // Validar Estado
   // Validar Estado (Permitir cancelar si está Recibido o Pendiente)
        if (pedido.estado !== 'Recibido' && pedido.estado !== 'Pendiente') {
        return res.status(400).json({ success: false, message: "El pedido ya está en preparación, no se puede cancelar." });
        }

    // Validar Tiempo (2 minutos)
    const ahora = new Date();
    const fechaPedido = new Date(pedido.fecha);
    const diferencia = ahora - fechaPedido;

      if (diferencia > 2 * 60 * 1000) { // <--- 2 minutos
      return res.status(400).json({ success: false, message: "Pasaron los 2 minutos para cancelar." });
    }

    // Ejecutar cancelación en el modelo
    await PedidoModel.cancelarPedido(id_pedido);

    // Avisar por Socket
    try {
      const io = getIO();
      io.emit('pedido_cancelado', { id: id_pedido });
    } catch (e) {}

    res.json({ success: true, message: "Pedido cancelado y stock restaurado." });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Error al cancelar pedido" });
  }
};


// Listar pedidos
exports.listarPedidosAdmin = async (req, res) => {
  try {
    const pedidos = await PedidoModel.listarPedidos();
    res.json({ success: true, pedidos });
  } catch (error) {
    res.status(500).json({ success: false, message: "Error listando pedidos" });
  }
};

// Cambiar estado
exports.cambiarEstadoPedido = async (req, res) => {
  const { id_pedido, nuevo_estado } = req.body;
  
  try {
    // Cambiar estado en BD
    if (nuevo_estado === 'Entregado') {
        await PedidoModel.finalizarPedidoAdmin(id_pedido);
    } else {
        await PedidoModel.actualizarEstado(id_pedido, nuevo_estado);
    }
    
    // Notificación Socket con TIPO
    try {
        const io = getIO();
        
        // Consultamos el tipo al modelo
        const tipo = await PedidoModel.obtenerTipoPedido(id_pedido);
        
        // Ver en la terminal qué tipo encontró
        console.log(`Enviando Socket Pedido #${id_pedido} | Estado: ${nuevo_estado} | Tipo: ${tipo}`);

        io.emit('actualizacion_pedido', { 
            id: id_pedido, 
            estado: nuevo_estado,
            tipo: tipo 
        });

    } catch(e) { console.error("Error socket:", e); }

    res.json({ success: true, message: "Estado actualizado" });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Error actualizando estado" });
  }
};

exports.asignarDelivery = async (req, res) => {
    const { id_pedido, id_delivery } = req.body;

    try {
        await PedidoModel.asignarDelivery(id_pedido, id_delivery);

        // Notificar cambio (Sigue estando 'Listo', pero ahora tiene dueño)
        try {
            const io = getIO();
            // Emitimos evento para que el panel del delivery se actualice
            io.emit('actualizacion_pedido', { id: id_pedido, estado: 'Listo' });
        } catch(e) {}

        res.json({ success: true, message: "Delivery asignado. Esperando retiro." });

    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al asignar delivery" });
    }
};


// Historial del Cliente
exports.misPedidos = async (req, res) => {
    const { id_usuario } = req.params;
    try {
        const pedidos = await PedidoModel.obtenerPorUsuario(id_usuario);
        res.json({ success: true, pedidos });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al obtener historial" });
    }
};


// Listar SOLO Reservas (Pedidos programados)
exports.listarReservasAdmin = async (req, res) => {
    try {
        const pedidos = await PedidoModel.listarReservas();
        res.json({ success: true, pedidos });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error listando reservas" });
    }
};


exports.listarVentas = async (req, res) => {
    try {
        const ventas = await PedidoModel.listarHistorialVentas();
        res.json({ success: true, ventas });
    } catch (error) {
        res.status(500).json({ success: false, message: "Error listando ventas" });
    }
};


// Crear Pedido desde CAJA 
exports.crearPedidoCaja = async (req, res) => {
    const { id_local, items, nombre_cliente, tipo_pedido, metodo_pago, total_pagado } = req.body;

    if (!items || items.length === 0) return res.status(400).json({ message: "El carrito está vacío" });
    if (!id_local) return res.status(400).json({ message: "Error de sesión: Falta ID Local" });

    try {
        const id_pedido = await PedidoModel.crearPedido({
            id_usuario: null,
            id_local: id_local,
            items: items, // Aquí van los items con {id, tipo, cantidad...}
            nombre_cliente: nombre_cliente || "Cliente Presencial",
            telefono_contacto: "-",
            direccion_entrega: tipo_pedido === 'Local' ? 'Mesa/Barra' : 'Retiro en mostrador',
            tipo_pedido: tipo_pedido,
            metodo_pago: metodo_pago,
            estado_de_pago: 'Pagado',
            estado: 'Entregado', // Marcamos como finalizado de inmediato
            fecha_programada: null
        });

        // Notificar socket (opcional, para actualizar caja o historial)
        try {
            const io = getIO();
            io.emit('nuevo_pedido', { id: id_pedido, estado: 'Entregado', tipo: 'Caja' });
        } catch(e) {}

        res.json({ success: true, id_pedido, message: "Venta registrada correctamente" });

    } catch (error) {
        console.error(error);
        if (error.message && error.message.includes('Stock insuficiente')) {
            return res.status(400).json({ success: false, message: error.message });
        }
        res.status(500).json({ success: false, message: "Error al registrar venta" });
    }
};



// Confirmar Pedido (Cliente) -> Pasa de 'Pendiente' a 'Recibido'
exports.confirmarPedidoCliente = async (req, res) => {
    const { id_pedido } = req.body;
    try {
        // 1. Cambiar estado en BD
        await PedidoModel.actualizarEstado(id_pedido, 'Recibido');
        
        // 2. Notificar por Socket
        try {
            const io = getIO();
            // Necesitamos el tipo para que la alerta del admin sea correcta
            const tipo = await PedidoModel.obtenerTipoPedido(id_pedido);
            
            io.emit('actualizacion_pedido', { 
                id: id_pedido, 
                estado: 'Recibido',
                tipo: tipo
            });
            
            // Opcional: Evento especial para sonido de "Nuevo Pedido Real"
            io.emit('nuevo_pedido', { id: id_pedido, estado: 'Recibido', tipo: tipo });

        } catch(e) { console.log(e); }

        res.json({ success: true, message: "Pedido enviado a cocina" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al confirmar" });
    }
};

exports.getEstadoPedido = async (req, res) => {
    try {
        const info = await PedidoModel.obtenerEstado(req.params.id);
        if(info) {
            res.json({ 
                success: true, 
                estado: info.estado, 
                tipo: info.tipo_pedido,
                fecha_programada: info.fecha_programada 
            });
        } else {
            res.json({ success: false });
        }
    } catch (e) { res.status(500).json({ success: false }); }
};

exports.obtenerBoleta = async (req, res) => {
    try {
        const idPedido = req.params.idPedido;
        const detalle = await Pedido.obtenerDetallePedidoCompleto(idPedido);
        
        res.json(detalle); 
        
    } catch (error) {
        console.error("Error al obtener detalle de boleta:", error);
        res.status(500).json({ error: 'No se pudo obtener el detalle del pedido.' });
    }
};

