const db = require('../config/database');
const { getIO } = require('../config/socket');

// ==========================================
//   FUNCIONES AUXILIARES DE STOCK (Privadas)
// ==========================================

async function procesarStockComida(connection, id_comida, cantidad_vendida, id_local) {
    const [receta] = await connection.query(`
        SELECT ci.id_ingrediente, ci.cantidad_base, i.nombre, i.unidad 
        FROM comida_ingrediente ci
        JOIN ingredientes i ON ci.id_ingrediente = i.id_ingredientes
        WHERE ci.id_comida = ?
    `, [id_comida]);

    if (receta.length > 0) {
        for (const ing of receta) {
            const consumoTotal = parseFloat(ing.cantidad_base) * parseFloat(cantidad_vendida);
            
            const [stockRow] = await connection.query(`
                SELECT stock FROM stock_local WHERE id_local = ? AND id_ingrediente = ?
            `, [id_local, ing.id_ingrediente]);

            if (stockRow.length === 0 || parseFloat(stockRow[0].stock) < consumoTotal) {
                throw new Error(`Sin stock suficiente de ingrediente: ${ing.nombre}`);
            }

            await connection.query(`
                UPDATE stock_local SET stock = stock - ? 
                WHERE id_local = ? AND id_ingrediente = ?
            `, [consumoTotal, id_local, ing.id_ingrediente]);

            verificarAlerta(ing.nombre, stockRow[0].stock - consumoTotal, ing.unidad);
        }
    }
}

async function procesarStockDirecto(connection, tabla, id_columna, id_producto, cantidad_vendida) {
    const [rows] = await connection.query(`SELECT nombre, stock FROM ${tabla} WHERE ${id_columna} = ?`, [id_producto]);
    
    if (rows.length === 0) throw new Error(`${tabla} no encontrado.`);
    
    const producto = rows[0];
    const consumo = parseFloat(cantidad_vendida);

    if (producto.stock < consumo) {
        throw new Error(`Sin stock suficiente de: ${producto.nombre} (Quedan ${producto.stock})`);
    }

    await connection.query(`UPDATE ${tabla} SET stock = stock - ? WHERE ${id_columna} = ?`, [consumo, id_producto]);
    verificarAlerta(producto.nombre, producto.stock - consumo, 'unidades');
}

async function procesarStockPromocion(connection, id_promocion, cantidad_promo, id_local) {
    const [comidas] = await connection.query("SELECT id_comida, cantidad FROM promocion_comida WHERE id_promocion = ?", [id_promocion]);
    for (const c of comidas) {
        await procesarStockComida(connection, c.id_comida, c.cantidad * cantidad_promo, id_local);
    }

    const [refrescos] = await connection.query("SELECT id_refresco, cantidad FROM promocion_refresco WHERE id_promocion = ?", [id_promocion]);
    for (const r of refrescos) {
        await procesarStockDirecto(connection, 'refresco', 'id_refresco', r.id_refresco, r.cantidad * cantidad_promo);
    }

    const [aderezos] = await connection.query("SELECT id_aderezo, cantidad FROM promocion_aderezo WHERE id_promocion = ?", [id_promocion]);
    for (const a of aderezos) {
        await procesarStockDirecto(connection, 'aderezo', 'id_aderezo', a.id_aderezo, a.cantidad * cantidad_promo);
    }
}

function verificarAlerta(nombre, stockRestante, unidad) {
    let umbral = 5; 
    if (unidad === 'gramos' || unidad === 'ml' || unidad === 'kg' || unidad === 'lt') umbral = 1000;

    if (stockRestante <= umbral) {
        try {
            const io = getIO();
            io.emit('alerta_stock', {
                producto: nombre,
                stock: stockRestante,
                unidad: unidad
            });
        } catch(e) {}
    }
}

// ==============================
//   FUNCIONES PÚBLICAS 
// ==============================
exports.crearPedido = async (datos) => {
    const ID_PRODUCTO_CUSTOM = 2; 
    const UMBRAL_BAJO = 5; 

    // Usamos el pool directamente (Modo simple, sin bloqueos)
    const pool = await db.getConnection();

    try {
        console.log("=== INICIO PROCESO DE PEDIDO (Finalizado con Alertas) ===");

        // A. Insertar PEDIDO (Cabecera)
        const sqlPedido = `
            INSERT INTO pedido 
            (id_usuario, id_local, id_delivery, id_promocion, nombre_cliente, telefono_contacto, direccion_entrega, tipo_pedido, metodo_pago, estado_de_pago, fecha_programada, estado)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const [resPedido] = await pool.query(sqlPedido, [
            datos.id_usuario || null, datos.id_local, null, null, 
            datos.nombre_cliente, datos.telefono_contacto || '', datos.direccion_entrega,
            datos.tipo_pedido, datos.metodo_pago, datos.estado_de_pago,
            datos.fecha_programada || null, datos.estado 
        ]);

        const idPedido = resPedido.insertId;
        console.log(`Pedido creado con ID: ${idPedido}`);

        // Procesar ITEMS (Guardar detalle y Descontar Stock con Alertas)
        for (const item of datos.items) {
            
            const idReal = item.id_origen || item.id || item.id_comida || item.id_refresco || item.id_aderezo || item.id_promocion;
            const cantidadItem = parseFloat(item.cantidad) || 1;
            
            let id_comida = null, id_refresco = null, id_aderezo = null, id_promocion = null, observacion = null;
            
            // --- PERSONALIZADO ---
            if (item.tipo === 'custom') {
                id_comida = ID_PRODUCTO_CUSTOM;
                
                // Construir observación
                if (item.detalle) {
                    observacion = `${item.nombre}. Base: ${item.detalle.base}. Extras: ${item.detalle.extras}`;
                } else {
                    observacion = item.nombre;
                }

                // Descontar Stock de Extras (stock_local)
                if (item.ingredientes_ids && Array.isArray(item.ingredientes_ids)) {
                    for (const idIngrediente of item.ingredientes_ids) {
                        await pool.query(`
                            UPDATE stock_local SET stock = stock - ? 
                            WHERE id_local = ? AND id_ingrediente = ?
                        `, [cantidadItem, datos.id_local, idIngrediente]);

                        //  ALERTA INGREDIENTES (Custom)
                        const [resStock] = await pool.query("SELECT stock FROM stock_local WHERE id_local = ? AND id_ingrediente = ?", [datos.id_local, idIngrediente]);
                        if (resStock.length > 0) {
                            const newStock = resStock[0].stock;
                            if (newStock <= 0) {
                                console.error(`¡ALERTA CRÍTICA! El Ingrediente ID ${idIngrediente} (Custom) ha llegado a 0.`);
                            } else if (newStock <= UMBRAL_BAJO) {
                                console.warn(`¡ALERTA BAJA! Ingrediente ID ${idIngrediente} tiene solo ${newStock} (Custom).`);
                            }
                        }
                    }
                }
            } 
            
            // COMIDA NORMAL
            else if (item.tipo === 'comida') {
                id_comida = idReal;
                
                // Buscar Receta y Descontar (stock_local)
                const [receta] = await pool.query("SELECT id_ingrediente, cantidad_base FROM comida_ingrediente WHERE id_comida = ?", [id_comida]);
                if (receta.length > 0) {
                    for (const ing of receta) {
                        const totalDesc = parseFloat(ing.cantidad_base) * cantidadItem;
                        await pool.query(`
                            UPDATE stock_local 
                            SET stock = stock - ? 
                            WHERE id_local = ? AND id_ingrediente = ?
                        `, [totalDesc, datos.id_local, ing.id_ingrediente]);

                        //ALERTA INGREDIENTES (Comida Normal)
                        const [resStock] = await pool.query("SELECT stock FROM stock_local WHERE id_local = ? AND id_ingrediente = ?", [datos.id_local, ing.id_ingrediente]);
                        if (resStock.length > 0) {
                            const newStock = resStock[0].stock;
                            if (newStock <= 0) {
                                console.error(`¡ALERTA CRÍTICA! El Ingrediente ID ${ing.id_ingrediente} (Comida Normal) ha llegado a 0.`);
                            } else if (newStock <= UMBRAL_BAJO) {
                                console.warn(`¡ALERTA BAJA! Ingrediente ID ${ing.id_ingrediente} tiene solo ${newStock} (Comida Normal).`);
                            }
                        }
                    }
                }
            } 
            
            // REFRESCO (Stock Directo)
            else if (item.tipo === 'refresco') {
                id_refresco = idReal;
                await pool.query("UPDATE refresco SET stock = stock - ? WHERE id_refresco = ?", [cantidadItem, id_refresco]);

                // ALERTA REFRESCO
                const [resStock] = await pool.query("SELECT nombre, stock FROM refresco WHERE id_refresco = ?", [id_refresco]);
                if (resStock.length > 0) {
                    const { nombre, stock: newStock } = resStock[0];
                    if (newStock <= 0) {
                        console.error(`¡ALERTA CRÍTICA! El refresco '${nombre}' (ID: ${id_refresco}) ha llegado a 0.`);
                    } else if (newStock <= UMBRAL_BAJO) {
                        console.warn(`¡ALERTA BAJA! Refresco '${nombre}' (ID: ${id_refresco}) tiene solo ${newStock} unidades.`);
                    }
                }
            } 
            
            // CASO D: ADEREZO (Stock Directo)
            else if (item.tipo === 'aderezo') {
                id_aderezo = idReal;
                await pool.query("UPDATE aderezo SET stock = stock - ? WHERE id_aderezo = ?", [cantidadItem, id_aderezo]);

                // ALERTA ADEREZO
                const [resStock] = await pool.query("SELECT nombre, stock FROM aderezo WHERE id_aderezo = ?", [id_aderezo]);
                if (resStock.length > 0) {
                    const { nombre, stock: newStock } = resStock[0];
                    if (newStock <= 0) {
                        console.error(`¡ALERTA CRÍTICA! El aderezo '${nombre}' (ID: ${id_aderezo}) ha llegado a 0.`);
                    } else if (newStock <= UMBRAL_BAJO) {
                        console.warn(`¡ALERTA BAJA! Aderezo '${nombre}' (ID: ${id_aderezo}) tiene solo ${newStock} unidades.`);
                    }
                }
            } 
            
            //  PROMOCIÓN (Descuento de Componentes)
            else if (item.tipo === 'promo') {
                id_promocion = idReal;

                // Procesar Comidas (Descontar Receta)
                const [comidasPromo] = await pool.query("SELECT id_comida, cantidad FROM promocion_comida WHERE id_promocion = ?", [id_promocion]);
                
                for (const promoComida of comidasPromo) {
                    const id_comida_promo = promoComida.id_comida;
                    const cantidad_promo_item = promoComida.cantidad;
                    const cantidadTotalComida = cantidadItem * cantidad_promo_item; 
                    
                    const [receta] = await pool.query("SELECT id_ingrediente, cantidad_base FROM comida_ingrediente WHERE id_comida = ?", [id_comida_promo]);
                    
                    if (receta.length > 0) {
                        for (const ing of receta) {
                            const totalDesc = parseFloat(ing.cantidad_base) * cantidadTotalComida;
                            await pool.query(`
                                UPDATE stock_local SET stock = stock - ? 
                                WHERE id_local = ? AND id_ingrediente = ?
                            `, [totalDesc, datos.id_local, ing.id_ingrediente]);
                            
                            // ALERTA INGREDIENTES (Promo)
                            const [resStock] = await pool.query("SELECT stock FROM stock_local WHERE id_local = ? AND id_ingrediente = ?", [datos.id_local, ing.id_ingrediente]);
                            if (resStock.length > 0) {
                                const newStock = resStock[0].stock;
                                if (newStock <= 0) {
                                    console.error(`¡ALERTA CRÍTICA! El Ingrediente ID ${ing.id_ingrediente} (Receta de Promo ID ${id_promocion}) ha llegado a 0.`);
                                } else if (newStock <= UMBRAL_BAJO) {
                                    console.warn(`¡ALERTA BAJA! Ingrediente ID ${ing.id_ingrediente} tiene solo ${newStock} (Receta de Promo ID ${id_promocion}).`);
                                }
                            }
                        }
                    }
                }
                
                // 2. Procesar Refrescos y Aderezos (Stock Directo)
                const [refrescosPromo] = await pool.query("SELECT id_refresco, cantidad FROM promocion_refresco WHERE id_promocion = ?", [id_promocion]);
                for (const promoRefresco of refrescosPromo) {
                    const cantidadTotalRefresco = cantidadItem * promoRefresco.cantidad;
                    await pool.query("UPDATE refresco SET stock = stock - ? WHERE id_refresco = ?", [cantidadTotalRefresco, promoRefresco.id_refresco]);
                    
                    // ALERTA REFRESCO (Promo)
                    const [resStock] = await pool.query("SELECT nombre, stock FROM refresco WHERE id_refresco = ?", [promoRefresco.id_refresco]);
                    if (resStock.length > 0) {
                        const { nombre, stock: newStock } = resStock[0];
                        if (newStock <= 0) {
                            console.error(`¡ALERTA CRÍTICA! El refresco '${nombre}' (Promo ID ${id_promocion}) ha llegado a 0.`);
                        } else if (newStock <= UMBRAL_BAJO) {
                            console.warn(`¡ALERTA BAJA! Refresco '${nombre}' (Promo ID ${id_promocion}) tiene solo ${newStock} unidades.`);
                        }
                    }
                }
                
                const [aderezosPromo] = await pool.query("SELECT id_aderezo, cantidad FROM promocion_aderezo WHERE id_promocion = ?", [id_promocion]);
                for (const promoAderezo of aderezosPromo) {
                    const cantidadTotalAderezo = cantidadItem * promoAderezo.cantidad;
                    await pool.query("UPDATE aderezo SET stock = stock - ? WHERE id_aderezo = ?", [cantidadTotalAderezo, promoAderezo.id_aderezo]);

                    // ALERTA ADEREZO (Promo)
                    const [resStock] = await pool.query("SELECT nombre, stock FROM aderezo WHERE id_aderezo = ?", [promoAderezo.id_aderezo]);
                    if (resStock.length > 0) {
                        const { nombre, stock: newStock } = resStock[0];
                        if (newStock <= 0) {
                            console.error(`¡ALERTA CRÍTICA! El aderezo '${nombre}' (Promo ID ${id_promocion}) ha llegado a 0.`);
                        } else if (newStock <= UMBRAL_BAJO) {
                            console.warn(`¡ALERTA BAJA! Aderezo '${nombre}' (Promo ID ${id_promocion}) tiene solo ${newStock} unidades.`);
                        }
                    }
                }
            }

            // C. Insertar Item en pedido_item
            const sqlItem = `
                INSERT INTO pedido_item 
                (id_pedido, id_comida, id_refresco, id_aderezo, id_promocion, cantidad, precio_unitario, observacion) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `;

            const precio = item.precio_venta || item.precio || 0;

            await pool.query(sqlItem, [
                idPedido, id_comida, id_refresco, id_aderezo, id_promocion,
                cantidadItem, precio, observacion
            ]);
        }

        return idPedido;

    } catch (error) {
        console.error("ERROR FATAL CREAR PEDIDO:", error);
        throw error;
    }
};

exports.cancelarPedido = async (id_pedido) => {
    const connection = await db.getConnection();
    // Lógica simplificada: Solo devolvemos ingredientes de comida por ahora
    const [items] = await connection.query(`SELECT id_comida, cantidad FROM pedido_item WHERE id_pedido = ?`, [id_pedido]);
    for (const item of items) {
        if(item.id_comida) {
            const [receta] = await connection.query(`SELECT id_ingrediente, cantidad_base FROM comida_ingrediente WHERE id_comida = ?`, [item.id_comida]);
            if (receta.length > 0) {
                for (const ing of receta) {
                    const devolucion = parseFloat(ing.cantidad_base) * parseFloat(item.cantidad);
                    await connection.query(`UPDATE stock_local SET stock = stock + ? WHERE id_local = 1 AND id_ingrediente = ?`, [devolucion, ing.id_ingrediente]);
                }
            }
        }
    }
    await connection.query(`UPDATE pedido SET estado = 'Cancelado' WHERE id_pedido = ?`, [id_pedido]);
    return true;
};




exports.listarPedidos = async () => {
    const pool = await db.getConnection();
    
    const sql = `
        SELECT 
            p.*,
            u.nombre AS nombre_usuario, u.apellido AS apellido_usuario,
            l.nombre AS nombre_local,
            GROUP_CONCAT(
                CONCAT(
                    pi.cantidad, 'x ', 
                    CASE
                        WHEN pi.observacion IS NOT NULL THEN pi.observacion
                        WHEN c.nombre IS NOT NULL THEN c.nombre
                        WHEN r.nombre IS NOT NULL THEN r.nombre
                        WHEN a.nombre IS NOT NULL THEN a.nombre
                        WHEN prom.nombre IS NOT NULL THEN prom.nombre
                        ELSE 'Item'
                    END
                ) SEPARATOR ', '
            ) AS detalle_productos
        FROM pedido p
        LEFT JOIN usuarios u ON p.id_usuario = u.id_usuario
        LEFT JOIN local l ON p.id_local = l.id_local
        JOIN pedido_item pi ON p.id_pedido = pi.id_pedido
        LEFT JOIN comida c ON pi.id_comida = c.id_comida
        LEFT JOIN refresco r ON pi.id_refresco = r.id_refresco
        LEFT JOIN aderezo a ON pi.id_aderezo = a.id_aderezo
        LEFT JOIN promocion prom ON pi.id_promocion = prom.id_promocion
        
        WHERE p.estado NOT IN ('Entregado', 'Cancelado')
        
        GROUP BY p.id_pedido
        ORDER BY p.fecha DESC
    `;

    const [rows] = await pool.query(sql);
    return rows; 
};

exports.listarReservas = async () => {
  const connection = await db.getConnection();
  const [rows] = await connection.query(`SELECT * FROM pedido WHERE fecha_programada IS NOT NULL AND estado NOT IN ('Entregado', 'Cancelado') ORDER BY fecha_programada ASC`);
  return rows;
};

exports.listarHistorialVentas = async () => {
  const connection = await db.getConnection();
  const sql = `
    SELECT p.*,
        (SELECT GROUP_CONCAT(CONCAT(pi.cantidad, 'x ', COALESCE(c.nombre, r.nombre, a.nombre, prom.nombre, 'Producto'), '|', pi.precio_unitario) SEPARATOR ', ')
         FROM pedido_item pi
         LEFT JOIN comida c ON pi.id_comida = c.id_comida
         LEFT JOIN refresco r ON pi.id_refresco = r.id_refresco
         LEFT JOIN aderezo a ON pi.id_aderezo = a.id_aderezo
         LEFT JOIN promocion prom ON pi.id_promocion = prom.id_promocion
         WHERE pi.id_pedido = p.id_pedido) AS detalle_productos
    FROM pedido p ORDER BY p.fecha DESC`;
  const [rows] = await connection.query(sql);
  return rows;
};

exports.actualizarEstado = async (id_pedido, nuevo_estado) => {
  const connection = await db.getConnection();
  await connection.query(`UPDATE pedido SET estado = ? WHERE id_pedido = ?`, [nuevo_estado, id_pedido]);
  return true;
};

exports.asignarDelivery = async (id_pedido, id_delivery) => {
    const connection = await db.getConnection();
    await connection.query(`UPDATE pedido SET id_delivery = ? WHERE id_pedido = ?`, [id_delivery, id_pedido]);
    await connection.query(`UPDATE delivery SET estado_reparto = 'En reparto' WHERE id_delivery = ?`, [id_delivery]);
    return true;
};

exports.finalizarPedidoAdmin = async (id_pedido) => {
    const connection = await db.getConnection();
    await connection.query(`UPDATE pedido SET estado = 'Entregado', estado_de_pago = 'Pagado' WHERE id_pedido = ?`, [id_pedido]);
    return true;
};



exports.obtenerPorUsuario = async (id_usuario) => {
    const pool = await db.getConnection();
    const sql = `
        SELECT 
            p.id_pedido, p.fecha, p.total, p.estado, p.tipo_pedido, 
            p.direccion_entrega, p.metodo_pago, p.estado_de_pago,
            
            GROUP_CONCAT(
                CONCAT(
                    pi.cantidad, 'x ', 
                    CASE
                        WHEN pi.observacion IS NOT NULL THEN pi.observacion
                        WHEN c.nombre IS NOT NULL THEN c.nombre
                        WHEN r.nombre IS NOT NULL THEN r.nombre
                        WHEN a.nombre IS NOT NULL THEN a.nombre
                        WHEN prom.nombre IS NOT NULL THEN prom.nombre
                        ELSE 'Item'
                    END
                ) SEPARATOR '|||' 
            ) AS detalle_productos
        FROM pedido p
        JOIN pedido_item pi ON p.id_pedido = pi.id_pedido
        LEFT JOIN comida c ON pi.id_comida = c.id_comida
        LEFT JOIN refresco r ON pi.id_refresco = r.id_refresco
        LEFT JOIN aderezo a ON pi.id_aderezo = a.id_aderezo
        LEFT JOIN promocion prom ON pi.id_promocion = prom.id_promocion
        
        WHERE p.id_usuario = ?
        GROUP BY p.id_pedido
        ORDER BY p.fecha DESC
    `;
    
    const [rows] = await pool.query(sql, [id_usuario]);
    
    // Procesamos para que el frontend pueda leer el detalle limpio
    rows.forEach(row => {
        if(row.detalle_productos) {
             row.detalle_productos = row.detalle_productos.replace(/\|\|\|/g, ', ');
        }
    });

    return rows;
};

exports.obtenerTipoPedido = async (id_pedido) => {
    const connection = await db.getConnection();
    const [rows] = await connection.query("SELECT tipo_pedido FROM pedido WHERE id_pedido = ?", [id_pedido]);
    return rows[0] ? rows[0].tipo_pedido : null;
};

exports.obtenerEstado = async (id_pedido) => {
    const connection = await db.getConnection();
    const [rows] = await connection.query("SELECT estado, tipo_pedido, fecha_programada FROM pedido WHERE id_pedido = ?", [id_pedido]);
    return rows[0];
};



// ==========================================
//  OBTENER DETALLE COMPLETO DEL PEDIDO (Para Boleta)
// ==========================================
exports.obtenerDetallePedidoCompleto = async (idPedido) => {
    const pool = await db.getConnection();
    
    // Consulta para obtener la información de la cabecera del pedido (cliente, local, total, etc.)
    const sqlPedido = `
        SELECT 
            p.id_pedido, p.fecha, p.total, p.nombre_cliente, p.telefono_contacto, p.direccion_entrega, p.tipo_pedido, 
            p.estado, p.metodo_pago, p.estado_de_pago,
            l.nombre AS nombre_local, l.direccion AS direccion_local
        FROM pedido p
        LEFT JOIN local l ON p.id_local = l.id_local
        WHERE p.id_pedido = ?;
    `;

    // Consulta para obtener todos los ítems del pedido con sus nombres
    const sqlItems = `
        SELECT 
            pi.cantidad, pi.precio_unitario, pi.observacion,
            -- Usamos COALESCE para obtener el nombre del producto vendido (Comida, Refresco, Aderezo, Promo)
            COALESCE(c.nombre, r.nombre, a.nombre, prom.nombre, 'Personalizado') AS nombre_producto,
            
            -- Definimos el tipo de producto para mostrar en la boleta
            CASE
                WHEN pi.id_comida = ${ID_PRODUCTO_CUSTOM} THEN 'Personalizado'
                WHEN pi.id_comida IS NOT NULL THEN 'Comida'
                WHEN pi.id_refresco IS NOT NULL THEN 'Refresco'
                WHEN pi.id_aderezo IS NOT NULL THEN 'Aderezo'
                WHEN pi.id_promocion IS NOT NULL THEN 'Promoción'
                ELSE 'Desconocido'
            END AS tipo_producto
        FROM pedido_item pi
        LEFT JOIN comida c ON pi.id_comida = c.id_comida
        LEFT JOIN refresco r ON pi.id_refresco = r.id_refresco
        LEFT JOIN aderezo a ON pi.id_aderezo = a.id_aderezo
        LEFT JOIN promocion prom ON pi.id_promocion = prom.id_promocion
        WHERE pi.id_pedido = ?;
    `;
    
    const [pedidoRows] = await pool.query(sqlPedido, [idPedido]);
    const [itemRows] = await pool.query(sqlItems, [idPedido]);

    if (pedidoRows.length === 0) {
        throw new Error('Pedido no encontrado.');
    }

    return {
        pedido: pedidoRows[0],
        items: itemRows
    };
};

