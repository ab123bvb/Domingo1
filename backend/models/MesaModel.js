const db = require('../config/database');

// Listar todas las mesas con el nombre del local
exports.listarMesas = async () => {
    const connection = await db.getConnection();
    const sql = `
        SELECT m.id_mesa, m.numero, m.cantidad_asientos, m.id_local, l.nombre as nombre_local
        FROM mesa m
        JOIN local l ON m.id_local = l.id_local
        ORDER BY l.nombre, m.numero
    `;
    const [rows] = await connection.query(sql);
    return rows;
};

// Obtener una mesa por ID (Para editar)
exports.obtenerPorId = async (id) => {
    const connection = await db.getConnection();
    const [rows] = await connection.query("SELECT * FROM mesa WHERE id_mesa = ?", [id]);
    return rows[0];
};

// Crear Mesa
exports.crearMesa = async (datos) => {
    const connection = await db.getConnection();
    const [res] = await connection.query(`
        INSERT INTO mesa (id_local, numero, cantidad_asientos) VALUES (?, ?, ?)
    `, [datos.id_local, datos.numero, datos.cantidad_asientos]);
    return res.insertId;
};

// Actualizar Mesa
exports.actualizarMesa = async (id, datos) => {
    const connection = await db.getConnection();
    await connection.query(`
        UPDATE mesa SET id_local = ?, numero = ?, cantidad_asientos = ? WHERE id_mesa = ?
    `, [datos.id_local, datos.numero, datos.cantidad_asientos, id]);
    return true;
};

// Eliminar Mesa
exports.eliminarMesa = async (id) => {
    const connection = await db.getConnection();
    await connection.query("DELETE FROM mesa WHERE id_mesa = ?", [id]);
    return true;
};


exports.existeNumeroEnLocal = async (id_local, numero, id_excluir = null) => {
    const connection = await db.getConnection();
    
    let sql = "SELECT id_mesa FROM mesa WHERE id_local = ? AND numero = ?";
    const params = [id_local, numero];

    if (id_excluir) {
        sql += " AND id_mesa != ?";
        params.push(id_excluir);
    }

    const [rows] = await connection.query(sql, params);
    return rows.length > 0;
};