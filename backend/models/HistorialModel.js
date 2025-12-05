const db = require('../config/database');

exports.obtenerHistorialCompleto = async () => {
    const connection = await db.getConnection();

    const sql = `
        SELECT 
            h.id_historial_actividad_usuarios AS id,
            h.fecha,
            h.evento,
            h.id_pedido,
            COALESCE(CONCAT(u.nombre, ' ', u.apellido), p.nombre_cliente, 'Visitante') AS usuario,
            
            -- SUBCONSULTA CORREGIDA PARA LEER TODO TIPO DE PRODUCTO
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
                WHERE pi.id_pedido = h.id_pedido
            ) AS detalle_productos,
            
            p.total
        FROM historial_actividad_usuarios h
        LEFT JOIN usuarios u ON h.id_usuario = u.id_usuario
        LEFT JOIN pedido p ON h.id_pedido = p.id_pedido
        ORDER BY h.fecha DESC
    `;

    const [rows] = await connection.query(sql);
    return rows;
};