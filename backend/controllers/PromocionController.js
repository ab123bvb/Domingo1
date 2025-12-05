const PromocionModel = require('../models/PromocionModel');

exports.listar = async (req, res) => {
    try {
        const promos = await PromocionModel.listar();
        res.json({ success: true, promos });
    } catch (e) { res.status(500).json({ message: "Error" }); }
};

exports.crear = async (req, res) => {
    const { nombre, descripcion, precio, items_json, disponible } = req.body;
    const ruta_imagen = req.file ? `/uploads/varios/${req.file.filename}` : null;
    const items = JSON.parse(items_json || '{}');

    try {
        await PromocionModel.crearPromocion(
            { nombre, descripcion, precio, disponible, ruta_imagen },
            items
        );
        res.json({ success: true, message: "Promoción creada" });
    } catch (e) { res.status(500).json({ message: "Error al crear" }); }
};

exports.actualizar = async (req, res) => {
    const { id } = req.params;
    const { nombre, descripcion, precio, items_json, disponible, ruta_actual } = req.body;
    const ruta_imagen = req.file ? `/uploads/varios/${req.file.filename}` : ruta_actual;
    const items = JSON.parse(items_json || '{}');

    try {
        await PromocionModel.actualizarPromocion(
            id,
            { nombre, descripcion, precio, disponible, ruta_imagen },
            items
        );
        res.json({ success: true, message: "Promoción actualizada" });
    } catch (e) { res.status(500).json({ message: "Error al actualizar" }); }
};

exports.obtenerUno = async (req, res) => {
    try {
        const promo = await PromocionModel.obtenerCompleta(req.params.id);
        res.json({ success: true, promo });
    } catch (e) { res.status(500).json({ message: "Error" }); }
};

exports.eliminar = async (req, res) => {
    try {
        await PromocionModel.eliminar(req.params.id);
        res.json({ success: true, message: "Eliminado" });
    } catch (e) { res.status(500).json({ message: "Error al eliminar" }); }
};