const db = require('../config/database');

// Listar todas las categorías
exports.listarCategorias = async () => {
    const connection = await db.getConnection();
    const [rows] = await connection.query("SELECT * FROM categoria_comida ORDER BY nombre ASC");
    return rows;
};
