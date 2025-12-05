const db = require('../config/database');

// Registrar o actualizar stock por local
exports.asignarStock = async (id_local, id_ingrediente, cantidad) => {
  const conn = await db.getConnection();

  const [rows] = await conn.query(
    `SELECT id_stock FROM stock_local WHERE id_local = ? AND id_ingrediente = ?`,
    [id_local, id_ingrediente]
  );

  if (rows.length > 0) {
    await conn.query(
      `UPDATE stock_local SET stock = ? WHERE id_local = ? AND id_ingrediente = ?`,
      [cantidad, id_local, id_ingrediente]
    );
  } else {
    await conn.query(
      `INSERT INTO stock_local (id_local, id_ingrediente, stock)
       VALUES (?, ?, ?)`,
      [id_local, id_ingrediente, cantidad]
    );
  }
  return true;
};

// Listar stock por local
exports.listarStockPorLocal = async (id_local) => {
  const conn = await db.getConnection();
  const [rows] = await conn.query(
    `SELECT s.id_stock, i.nombre, i.unidad, i.precio_unitario, s.stock
     FROM stock_local s
     JOIN ingredientes i ON s.id_ingrediente = i.id_ingredientes
     WHERE s.id_local = ?
     ORDER BY i.nombre ASC`,
    [id_local]
  );
  return rows;
};
