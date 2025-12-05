const RefrescoModel = require('../models/RefrescoModel');

exports.listar = async (req, res) => {
    try {
        const refrescos = await RefrescoModel.listar();
        res.json({ success: true, refrescos });
    } catch (e) { res.status(500).json({ message: "Error al listar" }); }
};

exports.crear = async (req, res) => {
    const { nombre, volumen_ml, marca, precio, stock, disponible } = req.body;
    const ruta_imagen = req.file ? `/uploads/varios/${req.file.filename}` : null;

    if(!nombre || !precio) return res.status(400).json({message: "Faltan datos"});

    try {
        await RefrescoModel.crear({ nombre, volumen_ml, marca, precio, stock, disponible, ruta_imagen });
        res.json({ success: true, message: "Refresco creado" });
    } catch (e) { res.status(500).json({ message: "Error al crear" }); }
};

exports.actualizar = async (req, res) => {
    const { id } = req.params;
    const { nombre, volumen_ml, marca, precio, stock, disponible, ruta_actual } = req.body;
    const ruta_imagen = req.file ? `/uploads/varios/${req.file.filename}` : ruta_actual;

    try {
        await RefrescoModel.actualizar(id, { nombre, volumen_ml, marca, precio, stock, disponible, ruta_imagen });
        res.json({ success: true, message: "Actualizado" });
    } catch (e) { res.status(500).json({ message: "Error al actualizar" }); }
};

exports.eliminar = async (req, res) => {
    try {
        await RefrescoModel.eliminar(req.params.id);
        res.json({ success: true, message: "Eliminado" });
    } catch (e) { res.status(500).json({ message: "Error al eliminar" }); }
};

exports.obtenerUno = async (req, res) => {
    try {
        const item = await RefrescoModel.obtenerPorId(req.params.id);
        res.json({ success: true, item });
    } catch (e) { res.status(500).json({ message: "Error" }); }
};