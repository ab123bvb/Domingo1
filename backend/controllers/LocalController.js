const LocalModel = require("../models/LocalModel");

// Registrar Local
exports.registrarLocal = async (req, res) => {
    const { nombre, direccion, telefono, ciudad, region } = req.body;

    // VALIDACIÓN ACTUALIZADA
    if (!nombre || !direccion || !telefono || !ciudad || !region) {
        return res.status(400).json({ success: false, message: "Faltan datos obligatorios (Teléfono requerido)." });
    }

    try {
        const id = await LocalModel.registrarLocal(nombre, direccion, telefono, ciudad, region);
        res.json({ success: true, message: "Local registrado correctamente", id_local: id });

    } catch (error) {
        console.error("Error registrando local:", error);
        res.status(500).json({ success: false, message: "Error interno del servidor" });
    }
};

// Listar Locales
exports.listarLocales = async (req, res) => {
    try {
        const locales = await LocalModel.listarLocales();
        res.json({ success: true, locales });
    } catch (error) {
        console.error("Error al listar locales:", error);
        res.status(500).json({ success: false, message: "Error del servidor" });
    }
};