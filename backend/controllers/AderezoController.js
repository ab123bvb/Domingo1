const AderezoModel = require('../models/AderezoModel');

exports.listar = async (req, res) => {
    try {
        const aderezos = await AderezoModel.listar();
        res.json({ success: true, aderezos });
    } catch (e) { res.status(500).json({ message: "Error al listar" }); }
};

exports.crear = async (req, res) => {
    const { nombre, unidad, precio, stock, disponible } = req.body;
    const ruta_imagen = req.file ? `/uploads/varios/${req.file.filename}` : null;

    if(!nombre || !precio) return res.status(400).json({message: "Faltan datos"});

    try {
        await AderezoModel.crear({ nombre, unidad, precio, stock, disponible, ruta_imagen });
        res.json({ success: true, message: "Aderezo creado" });
    } catch (e) { res.status(500).json({ message: "Error al crear" }); }
};

exports.actualizar = async (req, res) => {
    const { id } = req.params;
    const { nombre, unidad, precio, stock, disponible, ruta_actual } = req.body;
    const ruta_imagen = req.file ? `/uploads/varios/${req.file.filename}` : ruta_actual;

    try {
        await AderezoModel.actualizar(id, { nombre, unidad, precio, stock, disponible, ruta_imagen });
        res.json({ success: true, message: "Actualizado" });
    } catch (e) { res.status(500).json({ message: "Error al actualizar" }); }
};

exports.eliminar = async (req, res) => {
    try {
        await AderezoModel.eliminar(req.params.id);
        res.json({ success: true, message: "Eliminado" });
    } catch (e) { res.status(500).json({ message: "Error al eliminar" }); }
};

exports.obtenerUno = async (req, res) => {
    try {
        const item = await AderezoModel.obtenerPorId(req.params.id);
        res.json({ success: true, item });
    } catch (e) { res.status(500).json({ message: "Error" }); }
};