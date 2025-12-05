const db = require('../config/database');


exports.buscarMesasDisponibles = async (id_local, fecha, horaInicio) => {
    const connection = await db.getConnection();

    const sql = `
        SELECT m.id_mesa, m.numero, m.cantidad_asientos
        FROM mesa m
        WHERE m.id_local = ?
        AND m.id_mesa NOT IN (
            SELECT r.id_mesa 
            FROM reserva r
            WHERE r.fecha = ? 
            AND r.estado IN ('pendiente', 'confirmada') 
            AND (
                r.hora < ADDTIME(?, '01:29:59')  
                AND 
                ADDTIME(r.hora, '01:29:59') > ?
            )
        )
        ORDER BY m.cantidad_asientos, m.numero
    `;

    const [rows] = await connection.query(sql, [id_local, fecha, horaInicio, horaInicio]);
    return rows;
};

// Crear Reserva
exports.crearReserva = async (datos) => {
    const connection = await db.getConnection();
    const [res] = await connection.query(`
        INSERT INTO reserva 
        (id_usuario, nombre_cliente, telefono_contacto, id_mesa, id_local, hora, fecha, estado)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'pendiente')
    `, [
        datos.id_usuario, datos.nombre_cliente, datos.telefono_contacto,
        datos.id_mesa, datos.id_local, datos.hora, datos.fecha
    ]);
    return res.insertId;
};

// Listar Mis Reservas (Para el usuario)
exports.obtenerPorUsuario = async (id_usuario) => {
    const connection = await db.getConnection();
    const [rows] = await connection.query(`
        SELECT r.*, m.numero as numero_mesa, l.nombre as nombre_local, l.direccion, l.ciudad
        FROM reserva r
        JOIN mesa m ON r.id_mesa = m.id_mesa
        JOIN local l ON r.id_local = l.id_local
        WHERE r.id_usuario = ?
        ORDER BY r.fecha DESC, r.hora DESC
    `, [id_usuario]);
    return rows;
};

// Cambiar Estado (Confirmar / Cancelar)
exports.cambiarEstado = async (id_reserva, estado) => {
    const connection = await db.getConnection();
    await connection.query("UPDATE reserva SET estado = ? WHERE id_reserva = ?", [estado, id_reserva]);
    return true;
};


// Listar TODAS las reservas (Con distinción de Tipo Cliente)
exports.listarTodas = async () => {
    const connection = await db.getConnection();
    const sql = `
        SELECT 
            r.id_reserva,
            r.fecha,
            r.hora,
            r.estado,
            r.nombre_cliente,
            r.telefono_contacto,
            m.numero as numero_mesa,
            m.cantidad_asientos,
            l.nombre as nombre_local,
            -- LÓGICA NUEVA: Si tiene ID es Usuario, si es NULL es Invitado
            CASE 
                WHEN r.id_usuario IS NOT NULL THEN 'Usuario' 
                ELSE 'Invitado' 
            END as tipo_cliente
        FROM reserva r
        JOIN mesa m ON r.id_mesa = m.id_mesa
        JOIN local l ON r.id_local = l.id_local
        ORDER BY r.fecha DESC, r.hora ASC
    `;
    const [rows] = await connection.query(sql);
    return rows;
};