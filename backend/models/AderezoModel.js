const db = require('../config/database');

exports.listar = async () => {
    const connection = await db.getConnection();
    const [rows] = await connection.query("SELECT * FROM aderezo ORDER BY nombre ASC");
    return rows;
};

exports.obtenerPorId = async (id) => {
    const connection = await db.getConnection();
    const [rows] = await connection.query("SELECT * FROM aderezo WHERE id_aderezo = ?", [id]);
    return rows[0];
};

exports.crear = async (datos) => {
    const connection = await db.getConnection();
    const [res] = await connection.query(`
        INSERT INTO aderezo (nombre, unidad, precio, ruta_imagen, stock, disponible)
        VALUES (?, ?, ?, ?, ?, ?)
    `, [datos.nombre, datos.unidad, datos.precio, datos.ruta_imagen, datos.stock, datos.disponible || 'Disponible']);
    return res.insertId;
};

exports.actualizar = async (id, datos) => {
    const connection = await db.getConnection();
    
    let sql = "UPDATE aderezo SET nombre=?, unidad=?, precio=?, stock=?, disponible=?";
    const params = [datos.nombre, datos.unidad, datos.precio, datos.stock, datos.disponible];

    if (datos.ruta_imagen) {
        sql += ", ruta_imagen=?";
        params.push(datos.ruta_imagen);
    }

    sql += " WHERE id_aderezo=?";
    params.push(id);

    const [result] = await connection.query(sql, params);
    return result.affectedRows > 0;
};

exports.eliminar = async (id) => {
    const connection = await db.getConnection();
    const [result] = await connection.query("DELETE FROM aderezo WHERE id_aderezo = ?", [id]);
    return result.affectedRows > 0;
};