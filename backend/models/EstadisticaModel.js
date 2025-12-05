const db = require('../config/database');

// Tarjetas superiores
exports.obtenerKpisGenerales = async () => {
    const connection = await db.getConnection();
    const sql = `
        SELECT 
            (SELECT COALESCE(SUM(total), 0) FROM pedido WHERE estado = 'Entregado') as ventas_totales,
            (SELECT COUNT(*) FROM pedido WHERE estado = 'Entregado') as pedidos_completados,
            (SELECT COUNT(*) FROM pedido WHERE estado = 'Cancelado') as pedidos_cancelados,
            (SELECT COUNT(*) FROM usuarios) as total_clientes
    `;
    const [rows] = await connection.query(sql);
    return rows[0];
};

//  Ventas por Día (Para Gráfico de Línea)
exports.obtenerVentasPorDia = async () => {
    const connection = await db.getConnection();
    // Agrupa las ventas por fecha (YYYY-MM-DD) de los últimos 7 días o 30 días
    const sql = `
        SELECT DATE_FORMAT(fecha, '%Y-%m-%d') as dia, SUM(total) as total
        FROM pedido
        WHERE estado = 'Entregado'
        GROUP BY dia
        ORDER BY dia ASC
        LIMIT 30
    `;
    const [rows] = await connection.query(sql);
    return rows;
};

//  Productos Más Vendidos (Para Gráfico de Barras)
exports.obtenerProductosTop = async () => {
    const connection = await db.getConnection();
    const sql = `
        SELECT c.nombre, SUM(pi.cantidad) as cantidad_vendida
        FROM pedido_item pi
        JOIN comida c ON pi.id_comida = c.id_comida
        JOIN pedido p ON pi.id_pedido = p.id_pedido
        WHERE p.estado = 'Entregado'
        GROUP BY c.id_comida
        ORDER BY cantidad_vendida DESC
        LIMIT 5
    `;
    const [rows] = await connection.query(sql);
    return rows;
};

// Métodos de Pago (Para Gráfico de Torta)
exports.obtenerMetodosPago = async () => {
    const connection = await db.getConnection();
    const sql = `
        SELECT metodo_pago, COUNT(*) as cantidad
        FROM pedido
        WHERE estado = 'Entregado'
        GROUP BY metodo_pago
    `;
    const [rows] = await connection.query(sql);
    return rows;
};