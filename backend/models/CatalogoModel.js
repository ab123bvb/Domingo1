const db = require('../config/database');

exports.obtenerCatalogoCompleto = async () => {
    const connection = await db.getConnection();

    // 1. Traer Comidas (Unimos con categoría)
    const [comidas] = await connection.query(`
        SELECT 
            p.id_comida as id, 
            p.nombre, 
            p.descripcion, 
            p.precio_venta as precio, 
            p.ruta_imagen, 
            'comida' as tipo, 
            c.nombre as categoria 
        FROM comida p
        JOIN categoria_comida c ON p.id_categoria = c.id_categoria
        WHERE p.estado = 'Activo'
    `);

    // 2. Traer Refrescos
    const [refrescos] = await connection.query(`
        SELECT 
            id_refresco as id, 
            nombre, 
            CONCAT(marca, ' ', volumen_ml) as descripcion, 
            precio, 
            ruta_imagen, 
            'refresco' as tipo, 
            'Bebestibles' as categoria 
        FROM refresco
        WHERE disponible = 'Disponible'
    `);

    // 3. Traer Aderezos
    const [aderezos] = await connection.query(`
        SELECT 
            id_aderezo as id, 
            nombre, 
            unidad as descripcion, 
            precio, 
            ruta_imagen, 
            'aderezo' as tipo, 
            'Aderezos' as categoria 
        FROM aderezo
        WHERE disponible = 'Disponible'
    `);
    
    // 4. Traer Promociones
    const [promos] = await connection.query(`
        SELECT 
            id_promocion as id, 
            nombre, 
            descripcion, 
            precio, 
            ruta_imagen, 
            'promo' as tipo, 
            'Promociones' as categoria 
        FROM promocion
        WHERE disponible = 'Disponible'
    `);

    // Retornamos todo mezclado en un solo array
    return [...promos, ...comidas, ...refrescos, ...aderezos];
};