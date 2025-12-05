const db = require('../config/database');

exports.obtenerTotalesActuales = async (id_local) => {
    const connection = await db.getConnection();

    //  Buscar fecha del último cierre Y EL SALDO QUE QUEDÓ
    const [ultimoCierre] = await connection.query(`
        SELECT fecha_hora_cierre, total_en_caja 
        FROM cierre_de_caja 
        WHERE id_local = ? 
        ORDER BY fecha_hora_cierre DESC LIMIT 1
    `, [id_local]);

    const fechaInicio = ultimoCierre.length > 0 ? ultimoCierre[0].fecha_hora_cierre : '2000-01-01 00:00:00';
    
    // Este es el dinero que debería haber físicamente al abrir el turno
    const saldoInicial = ultimoCierre.length > 0 ? ultimoCierre[0].total_en_caja : 0;

    // Sumar ventas de HOY (Esto sigue igual)
    const sql = `
        SELECT 
            COALESCE(SUM(CASE WHEN metodo_pago = 'Efectivo' THEN total ELSE 0 END), 0) as total_efectivo,
            COALESCE(SUM(CASE WHEN metodo_pago IN ('Webpay', 'Debito/Credito') THEN total ELSE 0 END), 0) as total_sistema
        FROM pedido
        WHERE id_local = ? 
        AND fecha > ? 
        AND estado = 'Entregado'
    `;

    const [rows] = await connection.query(sql, [id_local, fechaInicio]);
    
    // Devolvemos todo junto
    return {
        total_efectivo: rows[0].total_efectivo,
        total_sistema: rows[0].total_sistema,
        saldo_inicial: saldoInicial // <--- DATO NUEVO
    };
};

// Guardar Cierre
exports.guardarCierre = async (datos) => {
    const connection = await db.getConnection();
    
    const sql = `
        INSERT INTO cierre_de_caja 
        (id_local, fecha_hora_cierre, saldo_inicial, total_sistema, total_efectivo, monto_retirado, total_global, total_en_caja, observaciones)
        VALUES (?, NOW(), ?, ?, ?, ?, ?, ?, ?)
    `;
    
    const [res] = await connection.query(sql, [
        datos.id_local, 
        datos.saldo_inicial,   
        datos.total_sistema, 
        datos.total_efectivo, 
        datos.monto_retirado, 
        datos.total_global,    // Calculado en el controlador
        datos.total_en_caja,   // Calculado en el controlador
        datos.observaciones
    ]);

    // Registrar qué admin lo hizo
    await connection.query(`
        INSERT INTO cierre_administrador (id_cierre_de_caja, id_administrador) VALUES (?, ?)
    `, [res.insertId, datos.id_admin]);

    return res.insertId;
};

// Listar Cierres Pasados
exports.listarCierres = async (id_local) => {
    const connection = await db.getConnection();
    const [rows] = await connection.query(`
        SELECT * FROM cierre_de_caja 
        WHERE id_local = ? 
        ORDER BY fecha_hora_cierre DESC LIMIT 10
    `, [id_local]);
    return rows;
};