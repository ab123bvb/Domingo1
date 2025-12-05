const db = require('../config/database');

exports.listar = async () => {
    const connection = await db.getConnection();
    const [rows] = await connection.query("SELECT * FROM refresco ORDER BY nombre ASC");
    return rows;
};

exports.obtenerPorId = async (id) => {
    const connection = await db.getConnection();
    const [rows] = await connection.query("SELECT * FROM refresco WHERE id_refresco = ?", [id]);
    return rows[0];
};

exports.crear = async (datos) => {
    const connection = await db.getConnection();
    const [res] = await connection.query(`
        INSERT INTO refresco (nombre, volumen_ml, marca, precio, ruta_imagen, stock, disponible)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [datos.nombre, datos.volumen_ml, datos.marca, datos.precio, datos.ruta_imagen, datos.stock, datos.disponible || 'Disponible']);
    return res.insertId;
};

exports.actualizar = async (id, datos) => {
    const connection = await db.getConnection();
    
    let sql = "UPDATE refresco SET nombre=?, volumen_ml=?, marca=?, precio=?, stock=?, disponible=?";
    const params = [datos.nombre, datos.volumen_ml, datos.marca, datos.precio, datos.stock, datos.disponible];

    if (datos.ruta_imagen) {
        sql += ", ruta_imagen=?";
        params.push(datos.ruta_imagen);
    }

    sql += " WHERE id_refresco=?";
    params.push(id);

    const [result] = await connection.query(sql, params);
    return result.affectedRows > 0;
};

exports.eliminar = async (id) => {
    const connection = await db.getConnection();
    const [result] = await connection.query("DELETE FROM refresco WHERE id_refresco = ?", [id]);
    return result.affectedRows > 0;
};