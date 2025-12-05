const db = require('../config/database');

exports.listar = async () => {
    const connection = await db.getConnection();
    const [rows] = await connection.query("SELECT * FROM promocion ORDER BY id_promocion DESC");
    return rows;
};

exports.obtenerCompleta = async (id) => {
    const connection = await db.getConnection();
    const [promo] = await connection.query("SELECT * FROM promocion WHERE id_promocion = ?", [id]);
    
    if(promo.length === 0) return null;

    // Traer detalles
    const [comidas] = await connection.query(`
        SELECT pc.id_comida, pc.cantidad, c.nombre 
        FROM promocion_comida pc JOIN comida c ON pc.id_comida = c.id_comida 
        WHERE pc.id_promocion = ?`, [id]);
        
    const [refrescos] = await connection.query(`
        SELECT pr.id_refresco, pr.cantidad, r.nombre 
        FROM promocion_refresco pr JOIN refresco r ON pr.id_refresco = r.id_refresco 
        WHERE pr.id_promocion = ?`, [id]);

    const [aderezos] = await connection.query(`
        SELECT pa.id_aderezo, pa.cantidad, a.nombre 
        FROM promocion_aderezo pa JOIN aderezo a ON pa.id_aderezo = a.id_aderezo 
        WHERE pa.id_promocion = ?`, [id]);

    return { ...promo[0], items: { comidas, refrescos, aderezos } };
};

exports.crearPromocion = async (promo, items) => {
    const connection = await db.getConnection();
    
    // Cabecera
    const [res] = await connection.query(`
        INSERT INTO promocion (nombre, descripcion, ruta_imagen, precio, disponible)
        VALUES (?, ?, ?, ?, ?)
    `, [promo.nombre, promo.descripcion, promo.ruta_imagen, promo.precio, promo.disponible || 'Disponible']);
    
    const idPromo = res.insertId;

    //  Insertar Items (Secuencial para evitar errores de conexión)
    if(items.comidas && items.comidas.length > 0) {
        const v = items.comidas.map(x => [idPromo, x.id, x.cantidad]);
        await connection.query("INSERT INTO promocion_comida (id_promocion, id_comida, cantidad) VALUES ?", [v]);
    }
    if(items.refrescos && items.refrescos.length > 0) {
        const v = items.refrescos.map(x => [idPromo, x.id, x.cantidad]);
        await connection.query("INSERT INTO promocion_refresco (id_promocion, id_refresco, cantidad) VALUES ?", [v]);
    }
    if(items.aderezos && items.aderezos.length > 0) {
        const v = items.aderezos.map(x => [idPromo, x.id, x.cantidad]);
        await connection.query("INSERT INTO promocion_aderezo (id_promocion, id_aderezo, cantidad) VALUES ?", [v]);
    }

    return idPromo;
};

exports.actualizarPromocion = async (id, promo, items) => {
    const connection = await db.getConnection();

    // Actualizar Cabecera
    let sql = "UPDATE promocion SET nombre=?, descripcion=?, precio=?, disponible=?";
    const params = [promo.nombre, promo.descripcion, promo.precio, promo.disponible];
    if (promo.ruta_imagen) {
        sql += ", ruta_imagen=?";
        params.push(promo.ruta_imagen);
    }
    sql += " WHERE id_promocion=?";
    params.push(id);
    await connection.query(sql, params);

    //Limpiar detalles viejos
    await connection.query("DELETE FROM promocion_comida WHERE id_promocion = ?", [id]);
    await connection.query("DELETE FROM promocion_refresco WHERE id_promocion = ?", [id]);
    await connection.query("DELETE FROM promocion_aderezo WHERE id_promocion = ?", [id]);

    // Insertar nuevos
    if(items.comidas && items.comidas.length > 0) {
        const v = items.comidas.map(x => [id, x.id, x.cantidad]);
        await connection.query("INSERT INTO promocion_comida (id_promocion, id_comida, cantidad) VALUES ?", [v]);
    }
    if(items.refrescos && items.refrescos.length > 0) {
        const v = items.refrescos.map(x => [id, x.id, x.cantidad]);
        await connection.query("INSERT INTO promocion_refresco (id_promocion, id_refresco, cantidad) VALUES ?", [v]);
    }
    if(items.aderezos && items.aderezos.length > 0) {
        const v = items.aderezos.map(x => [id, x.id, x.cantidad]);
        await connection.query("INSERT INTO promocion_aderezo (id_promocion, id_aderezo, cantidad) VALUES ?", [v]);
    }

    return true;
};

exports.eliminar = async (id) => {
    const connection = await db.getConnection();
    // Borrar hijos primero por FK
    await connection.query("DELETE FROM promocion_comida WHERE id_promocion = ?", [id]);
    await connection.query("DELETE FROM promocion_refresco WHERE id_promocion = ?", [id]);
    await connection.query("DELETE FROM promocion_aderezo WHERE id_promocion = ?", [id]);
    // Borrar padre
    await connection.query("DELETE FROM promocion WHERE id_promocion = ?", [id]);
    return true;
};