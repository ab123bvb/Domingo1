const db = require("../config/database");

// Registrar nuevo local
exports.registrarLocal = async (nombre, direccion, telefono, ciudad, region) => {
    const connection = await db.getConnection();
    
    const sql = `
        INSERT INTO local (nombre, direccion, telefono, ciudad, region) 
        VALUES (?, ?, ?, ?, ?)
    `;
    
    // El ID es auto_increment, así que no lo enviamos
    const [result] = await connection.query(sql, [nombre, direccion, telefono, ciudad, region]);
    
    return result.insertId;
};

// Listar locales
exports.listarLocales = async () => {
    const connection = await db.getConnection();
    const [rows] = await connection.query(`
        SELECT id_local, nombre, direccion, telefono, ciudad, region
        FROM local
        ORDER BY nombre ASC
    `);
    return rows;
};