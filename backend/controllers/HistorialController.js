const HistorialModel = require('../models/HistorialModel');

exports.listarActividad = async (req, res) => {
    try {
        const historial = await HistorialModel.obtenerHistorialCompleto();
        res.json({ success: true, historial });
    } catch (error) {
        console.error("Error listando historial:", error);
        res.status(500).json({ success: false, message: "Error al obtener historial" });
    }
};