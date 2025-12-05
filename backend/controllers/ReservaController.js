const ReservaModel = require('../models/ReservaModel');
const { getIO } = require('../config/socket'); //IMPORTACIÓN DE WEBSOCKET
exports.buscarDisponibilidad = async (req, res) => {
    const { id_local, fecha, hora } = req.body;
    if(!id_local || !fecha || !hora) return res.status(400).json({message: "Datos incompletos"});

    try {
        const mesas = await ReservaModel.buscarMesasDisponibles(id_local, fecha, hora);
        res.json({ success: true, mesas });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al buscar mesas" });
    }
};

exports.crear = async (req, res) => {
    try {
        const id = await ReservaModel.crearReserva(req.body);

        // Notificación de Nueva Reserva 
        try {
            const io = getIO();
            io.emit('nueva_reserva', {
                id: id,
                cliente: req.body.nombre_cliente,
                fecha: req.body.fecha,
                hora: req.body.hora,
                mesa: req.body.id_mesa
            });
        } catch (socketError) { console.warn("Error socket reserva"); }

        res.json({ success: true, message: "Reserva creada con éxito", id_reserva: id });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al reservar" });
    }
};

exports.misReservas = async (req, res) => {
    try {
        const reservas = await ReservaModel.obtenerPorUsuario(req.params.id_usuario);
        res.json({ success: true, reservas });
    } catch (error) {
        res.status(500).json({ success: false, message: "Error cargando reservas" });
    }
};

exports.cambiarEstado = async (req, res) => {
    const { id_reserva, estado } = req.body;
    try {
        await ReservaModel.cambiarEstado(id_reserva, estado);
        
        // NOTIFICACIÓN DE CAMBIO DE ESTADO 
        try {
            const io = getIO();
            io.emit('actualizacion_reserva', { 
                id: id_reserva, 
                estado: estado 
            });
        } catch(e) { console.warn("Socket error"); }

        res.json({ success: true, message: `Reserva ${estado}` });
    } catch (error) {
        res.status(500).json({ success: false, message: "Error actualizando reserva" });
    }
};

exports.listarAdmin = async (req, res) => {
    try {
        const reservas = await ReservaModel.listarTodas();
        res.json({ success: true, reservas });
    } catch (error) {
        res.status(500).json({ success: false, message: "Error listando reservas" });
    }
};