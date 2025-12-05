const db = require('../config/database');

// Registrar nueva comida
exports.registrarComida = async (
  id_local, id_categoria, nombre, descripcion, precio_venta, ruta_imagen, estado
) => {

  const connection = await db.getConnection();

  const [result] = await connection.query(
    `INSERT INTO comida 
    (id_local, id_categoria, nombre, descripcion, precio_venta, ruta_imagen, estado)
    VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id_local, id_categoria, nombre, descripcion, precio_venta, ruta_imagen, estado]
  );

  return result.insertId;
};

exports.listarComidas = async () => {
    const pool = await db.getConnection();

    const [rows] = await pool.query(`
        SELECT 
            c.*, 
            l.nombre AS local,
            cat.nombre AS categoria,

            ROUND(c.precio_venta * 1.19, 2) AS precio_con_iva

        FROM comida c
        INNER JOIN categoria_comida cat ON c.id_categoria = cat.id_categoria
        INNER JOIN local l ON c.id_local = l.id_local
        WHERE c.nombre != 'Producto Personalizado'
        ORDER BY c.id_comida DESC
    `);

    return rows;
};


// Obtener comida por ID
exports.obtenerComidaPorId = async (id) => {
  const connection = await db.getConnection();

  const [rows] = await connection.query(`
    SELECT 
      c.*,
      cat.nombre AS categoria,
      l.nombre AS local
    FROM comida c
    INNER JOIN categoria_comida cat ON cat.id_categoria = c.id_categoria
    INNER JOIN local l ON l.id_local = c.id_local
    WHERE c.id_comida = ?
  `, [id]);

  return rows[0];
};

// Actualizar comida
exports.actualizarComida = async (
  id, id_categoria, nombre, descripcion, precio_venta, ruta_imagen, estado
) => {

  const connection = await db.getConnection();

  const [result] = await connection.query(
    `UPDATE comida SET 
      id_categoria = ?, 
      nombre = ?, 
      descripcion = ?, 
      precio_venta = ?, 
      ruta_imagen = ?, 
      estado = ?
     WHERE id_comida = ?`,
    [id_categoria, nombre, descripcion, precio_venta, ruta_imagen, estado, id]
  );

  return result.affectedRows > 0;
};

// Cambiar estado
exports.cambiarEstado = async (id, nuevoEstado) => {
  const connection = await db.getConnection();

  const [result] = await connection.query(
    `UPDATE comida SET estado = ? WHERE id_comida = ?`,
    [nuevoEstado, id]
  );

  return result.affectedRows > 0;
};


// ==========================================
// LOGICA DE RECETAS
// ====// ==========================================
// Guardar Receta
exports.guardarReceta = async (id_comida, ingredientes) => {
  // 1. Obtenemos la conexión tal como lo haces en registrarComida
  const connection = await db.getConnection();

  // NOTA: Quitamos el try-catch complejo con rollback porque tu driver no lo soporta así.
  // Si hay un error, el controlador lo atrapará de todas formas.

  // PASO A: Eliminar ingredientes anteriores de esta comida (Limpieza)
  await connection.query(
    `DELETE FROM comida_ingrediente WHERE id_comida = ?`,
    [id_comida]
  );

  // PASO B: Insertar los nuevos ingredientes (si el array no está vacío)
  if (ingredientes && ingredientes.length > 0) {
    
    // Preparamos el array para inserción masiva
    const valores = ingredientes.map((ing) => [
      id_comida,
      ing.id,       // id_ingrediente
      ing.cantidad  // cantidad_base
    ]);

    await connection.query(
      `INSERT INTO comida_ingrediente (id_comida, id_ingrediente, cantidad_base) VALUES ?`,
      [valores]
    );
  }

  return true;
};

// Obtener receta
exports.obtenerReceta = async (id_comida) => {
  const connection = await db.getConnection();

  const [rows] = await connection.query(`
      SELECT 
        i.id_ingredientes AS id, 
        i.nombre, 
        i.unidad, 
        ci.cantidad_base AS cantidad
      FROM comida_ingrediente ci
      INNER JOIN ingredientes i ON ci.id_ingrediente = i.id_ingredientes
      WHERE ci.id_comida = ?
    `, [id_comida]);

  return rows;
};