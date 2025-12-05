const CatalogoModel = require('../models/CatalogoModel');

exports.obtenerTodo = async (req, res) => {
    try {
        // Solo llamamos al modelo
        const catalogo = await CatalogoModel.obtenerCatalogoCompleto();
        res.json({ success: true, catalogo });

    } catch (error) {
        console.error("Error en CatalogoController:", error);
        res.status(500).json({ success: false, message: "Error cargando catálogo" });
    }
};