const CategoriaModel = require('../models/CategoriaModel');

exports.listarCategorias = async (req, res) => {
    try {
        const categorias = await CategoriaModel.listarCategorias();
        res.json({ success: true, categorias });
    } catch (error) {
        console.error("Error al listar categorías:", error);
        res.status(500).json({ success: false, message: "Error del servidor" });
    }
};
