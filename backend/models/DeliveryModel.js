const db = require('../config/database');

// ============================================================
//   VALIDACIONES DE EXISTENCIA
// ============================================================

// Verificar si un delivery ya existe por RUT
exports.existeDeliveryRut = async (rut) => {
  const connection = await db.getConnection();
  const [rows] = await connection.query(
    'SELECT id_delivery FROM delivery WHERE rut = ?',
    [rut]
  );
  return rows.length > 0;
};

// Verificar si un delivery ya existe por EMAIL
exports.existeDeliveryEmail = async (email) => {
  const connection = await db.getConnection();
  const [rows] = await connection.query(
    'SELECT id_delivery FROM delivery WHERE email = ?',
    [email]
  );
  return rows.length > 0;
};

// Verificar si un delivery está inactivo
exports.DeliveryInactivo = async (email) => {
  const connection = await db.getConnection();
  const [rows] = await connection.query(
    'SELECT id_delivery FROM delivery WHERE email = ? AND estado = "Inactivo"',
    [email]
  );
  return rows.length > 0;
};

// ============================================================
//   CREAR DELIVERY
// ============================================================

exports.crearDelivery = async (id_local, rut, nombre, apellido, direccion, email, password) => {
  const connection = await db.getConnection();
  const [result] = await connection.query(
    `INSERT INTO delivery 
     (id_local, rut, nombre, apellido, direccion, email, password, estado_reparto, estado)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'Inactivo', 'Activo')`, // Ajustado para incluir estado inicial
    [id_local, rut, nombre, apellido, direccion, email, password]
  );
  return result.insertId;
};

// ============================================================
//   BÚSQUEDAS
// ============================================================

// Buscar delivery por email (para login)
exports.buscarPorEmail = async (email) => {
  const connection = await db.getConnection();
  const [rows] = await connection.query(
    'SELECT * FROM delivery WHERE email = ? LIMIT 1',
    [email]
  );
  return rows[0];
};

// Buscar delivery por RUT y correo (para recuperar contraseña)
exports.buscarPorRutYCorreo = async (rut, email) => {
  const connection = await db.getConnection();
  const [rows] = await connection.query(
    'SELECT * FROM delivery WHERE rut = ? AND email = ? LIMIT 1',
    [rut, email]
  );
  return rows[0];
};

// ============================================================
//   ACTUALIZAR DATOS
// ============================================================

// Actualizar contraseña por RUT y correo
exports.actualizarPasswordPorCorreo = async (rut, email, nuevaPassword) => {
  const connection = await db.getConnection();
  const [result] = await connection.query(
    'UPDATE delivery SET password = ? WHERE rut = ? AND email = ?',
    [nuevaPassword, rut, email]
  );
  return result.affectedRows > 0;
};

// ============================================================
//   OBTENER LISTA DE LOCALES DISPONIBLES
// ============================================================

exports.obtenerLocales = async () => {
  const connection = await db.getConnection();
  const [rows] = await connection.query(
    'SELECT id_local, nombre, direccion, ciudad FROM local'
  );
  return rows;
};

// ============================================================
//   NUEVAS FUNCIONES (Gestión de Pedidos)
// ============================================================

// Listar solo los disponibles para asignar (Para el Admin)
exports.listarDisponibles = async () => {
    const connection = await db.getConnection();
    const [rows] = await connection.query(`
        SELECT id_delivery, nombre, apellido 
        FROM delivery 
        WHERE estado_reparto = 'Disponible' AND estado = 'Activo'
    `);
    return rows;
};

// Cambiar estado de disponibilidad (Disponible / Inactivo)
exports.cambiarEstadoReparto = async (id_delivery, nuevo_estado) => {
    const connection = await db.getConnection();
    
    const [result] = await connection.query(`
        UPDATE delivery 
        SET estado_reparto = ? 
        WHERE id_delivery = ?
    `, [nuevo_estado, id_delivery]);
    
    // Devolvemos true SOLO si se afectó alguna fila
    return result.affectedRows > 0;
};


// Obtener pedidos asignados a este repartidor (Activos) y el detalle del pedido
exports.obtenerMisPedidos = async (id_delivery) => {
    const connection = await db.getConnection();
    
    const sql = `
        SELECT 
            p.*,
            (
                SELECT GROUP_CONCAT(
                    CONCAT(
                        pi.cantidad, 'x ', 
                        COALESCE(c.nombre, r.nombre, a.nombre, prom.nombre, 'Producto')
                    ) SEPARATOR ', '
                )
                FROM pedido_item pi
                LEFT JOIN comida c ON pi.id_comida = c.id_comida
                LEFT JOIN refresco r ON pi.id_refresco = r.id_refresco
                LEFT JOIN aderezo a ON pi.id_aderezo = a.id_aderezo
                LEFT JOIN promocion prom ON pi.id_promocion = prom.id_promocion
                WHERE pi.id_pedido = p.id_pedido
            ) AS detalle_productos
        FROM pedido p
        WHERE p.id_delivery = ? 
        AND p.estado IN ('Listo', 'En camino')
        ORDER BY p.fecha DESC
    `;
    const [rows] = await connection.query(sql, [id_delivery]);
    return rows;
};

// Finalizar entrega (
exports.finalizarEntrega = async (id_pedido, id_delivery) => {
    const connection = await db.getConnection();

    // 1. Pedido a Entregado y Pagado
    await connection.query(
        "UPDATE pedido SET estado = 'Entregado', estado_de_pago = 'Pagado' WHERE id_pedido = ?", 
        [id_pedido]
    );

    // 2. Repartidor vuelve a estar Disponible
    await connection.query(
        "UPDATE delivery SET estado_reparto = 'Disponible' WHERE id_delivery = ?", 
        [id_delivery]
    );

    return true;
};

// Obtener estado actual (Para saber si cargar el switch activado o no)
exports.obtenerEstadoActual = async (id_delivery) => {
    const connection = await db.getConnection();
    const [rows] = await connection.query(
        "SELECT estado_reparto FROM delivery WHERE id_delivery = ?", 
        [id_delivery]
    );
    return rows[0]; // Retorna { estado_reparto: 'Disponible' }
};