const db = require('../config/database');

// Listar TODOS (Activos e Inactivos) -> Para el Panel Admin
exports.listarTodos = async () => {
    const connection = await db.getConnection();
    // CAMBIO AQUÍ: De 'ORDER BY nombre' a 'ORDER BY id_ingredientes'
    const [rows] = await connection.query("SELECT * FROM ingredientes ORDER BY id_ingredientes ASC");
    return rows;
};
// Listar SOLO DISPONIBLES -> Para Clientes y Recetas
exports.listarDisponibles = async () => {
    const connection = await db.getConnection();
    const [rows] = await connection.query("SELECT * FROM ingredientes WHERE disponible='Disponible' ORDER BY nombre ASC");
    return rows;
};

// Obtener por ID
exports.obtenerPorId = async (id) => {
    const connection = await db.getConnection();
    const [rows] = await connection.query("SELECT * FROM ingredientes WHERE id_ingredientes = ?", [id]);
    return rows[0];
};

// Crear Ingrediente (AHORA CON EXTRAS)
exports.crearIngrediente = async (datos) => {
    const connection = await db.getConnection();
    
    // 1. Insertar con los nuevos campos (es_extra, precio_extra)
    const [resIng] = await connection.query(`
        INSERT INTO ingredientes 
        (nombre, unidad, tipo_unidad_compra, precio_compra, precio_unitario, es_extra, precio_extra, disponible)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'Disponible')
    `, [
        datos.nombre, 
        datos.unidad, 
        datos.tipo_unidad_compra, 
        datos.precio_compra, 
        datos.precio_unitario,
        datos.es_extra,      
        datos.precio_extra   
    ]);
    
    const idIngrediente = resIng.insertId;

    // 2. Inicializar Stock en 0 para el local
    const idLocal = datos.id_local || 1;
    await connection.query(`
        INSERT INTO stock_local (id_local, id_ingrediente, stock) VALUES (?, ?, 0)
    `, [idLocal, idIngrediente]);

    return idIngrediente;
};

// Actualizar Ingrediente (AHORA CON EXTRAS)
exports.actualizarIngrediente = async (id, datos) => {
    const connection = await db.getConnection();
    
    // Actualizar incluyendo los nuevos campos
    await connection.query(`
        UPDATE ingredientes 
        SET 
            nombre=?, 
            unidad=?, 
            tipo_unidad_compra=?, 
            precio_compra=?, 
            precio_unitario=?,
            es_extra=?,     
            precio_extra=?    
        WHERE id_ingredientes=?
    `, [
        datos.nombre, 
        datos.unidad, 
        datos.tipo_unidad_compra, 
        datos.precio_compra, 
        datos.precio_unitario, 
        datos.es_extra,       
        datos.precio_extra, 
        id
    ]);
    
    return true;
};

// Cambiar Estado (Disponible/No disponible)
exports.cambiarEstado = async (id, estado) => {
    const connection = await db.getConnection();
    await connection.query("UPDATE ingredientes SET disponible = ? WHERE id_ingredientes = ?", [estado, id]);
    return true;
};

// Reponer Stock (Para el módulo de stock)
exports.agregarStock = async (id_local, id_ingrediente, cantidad) => {
    const connection = await db.getConnection();
    const [existe] = await connection.query("SELECT id_stock FROM stock_local WHERE id_local = ? AND id_ingrediente = ?", [id_local, id_ingrediente]);

    if (existe.length === 0) {
        await connection.query("INSERT INTO stock_local (id_local, id_ingrediente, stock) VALUES (?, ?, ?)", [id_local, id_ingrediente, cantidad]);
    } else {
        await connection.query("UPDATE stock_local SET stock = stock + ? WHERE id_local = ? AND id_ingrediente = ?", [cantidad, id_local, id_ingrediente]);
    }
    return true;
};

// Listar Stock por Local
exports.listarStockPorLocal = async (id_local) => {
    const connection = await db.getConnection();
    const sql = `
        SELECT i.nombre, i.unidad, i.precio_unitario, s.stock
        FROM stock_local s
        JOIN ingredientes i ON s.id_ingrediente = i.id_ingredientes
        WHERE s.id_local = ?
    `;
    const [rows] = await connection.query(sql, [id_local]);
    return rows;
};


// Listar SOLO EXTRAS (Para el menú del cliente)
exports.listarExtras = async () => {
    const connection = await db.getConnection();
    // Filtramos por es_extra = 1 y que esté Disponible
    const [rows] = await connection.query("SELECT * FROM ingredientes WHERE es_extra = 1 AND disponible = 'Disponible' ORDER BY nombre ASC");
    return rows;
};