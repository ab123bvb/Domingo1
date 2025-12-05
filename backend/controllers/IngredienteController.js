const IngredienteModel = require('../models/ingredienteModel'); // Asegúrate que la ruta sea correcta

// Listar todos
exports.listar = async (req, res) => {
    try {
        const ingredientes = await IngredienteModel.listarTodos();
        res.json({ success: true, ingredientes });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al listar ingredientes" });
    }
};

// Obtener uno por ID
exports.obtener = async (req, res) => {
    try {
        const ingrediente = await IngredienteModel.obtenerPorId(req.params.id);
        if (!ingrediente) {
            return res.status(404).json({ success: false, message: "Ingrediente no encontrado" });
        }
        res.json({ success: true, ingrediente });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al obtener ingrediente" });
    }
};

// REGISTRAR INGREDIENTE
exports.registrar = async (req, res) => {
    try {
        // 1. Extraer datos del body, INCLUYENDO LOS NUEVOS
        const { nombre, unidad, precio_compra, tipo_unidad_compra, es_extra, precio_extra } = req.body;

        // 2. Validaciones básicas
        if (!nombre || !unidad || !precio_compra || !tipo_unidad_compra) {
            return res.status(400).json({ success: false, message: "Faltan datos obligatorios." });
        }

        // 3. Lógica de Negocio: Calcular Precio Unitario
        let precioUnitario = parseFloat(precio_compra);
        if (tipo_unidad_compra === 'kg' || tipo_unidad_compra === 'lt') {
            precioUnitario = precioUnitario / 1000;
        }

        // 4. Preparar objeto para el modelo (Sanitizando valores extra)
        const datosIngrediente = {
            nombre,
            unidad,
            tipo_unidad_compra,
            precio_compra: parseFloat(precio_compra),
            precio_unitario: precioUnitario,
            // Si viene null o undefined, ponemos 0
            es_extra: es_extra ? parseInt(es_extra) : 0, 
            precio_extra: precio_extra ? parseFloat(precio_extra) : 0
        };

        // 5. Llamar al Modelo
        const idNuevo = await IngredienteModel.crearIngrediente(datosIngrediente);

        res.json({ success: true, message: "Ingrediente registrado correctamente", id: idNuevo });

    } catch (error) {
        console.error("Error en registrar:", error);
        res.status(500).json({ success: false, message: "Error interno al registrar ingrediente" });
    }
};

// EDITAR INGREDIENTE
exports.editar = async (req, res) => {
    try {
        const { id } = req.params;
        const { nombre, unidad, precio_compra, tipo_unidad_compra, es_extra, precio_extra } = req.body;

        // Lógica de Negocio: Recalcular precio unitario si cambiaron los datos de compra
        let precioUnitario = parseFloat(precio_compra);
        if (tipo_unidad_compra === 'kg' || tipo_unidad_compra === 'lt') {
            precioUnitario = precioUnitario / 1000;
        }

        const datosActualizados = {
            nombre,
            unidad,
            tipo_unidad_compra,
            precio_compra: parseFloat(precio_compra),
            precio_unitario: precioUnitario,
            es_extra: es_extra ? parseInt(es_extra) : 0,
            precio_extra: precio_extra ? parseFloat(precio_extra) : 0
        };

        await IngredienteModel.actualizarIngrediente(id, datosActualizados);

        res.json({ success: true, message: "Ingrediente actualizado correctamente" });

    } catch (error) {
        console.error("Error en editar:", error);
        res.status(500).json({ success: false, message: "Error al actualizar ingrediente" });
    }
};

// CAMBIAR ESTADO (Disponible / No disponible)
exports.cambiarEstado = async (req, res) => {
    try {
        const { id } = req.params;
        const { disponible } = req.body; // Espera "Disponible" o "No disponible"
        
        await IngredienteModel.cambiarEstado(id, disponible);
        
        res.json({ success: true, message: `Ingrediente ahora está ${disponible}` });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al cambiar estado" });
    }
};

// Manejo de Stock (Si lo necesitas en este controlador)
exports.asignarStock = async (req, res) => {
    try {
        const { id_local, id_ingrediente, stock } = req.body;
        // Validar
        if(!id_local || !id_ingrediente || stock === undefined) {
             return res.status(400).json({ success: false, message: "Datos incompletos para asignar stock" });
        }

        await IngredienteModel.agregarStock(id_local, id_ingrediente, parseInt(stock));
        res.json({ success: true, message: "Stock actualizado correctamente" });

    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al asignar stock" });
    }
};

exports.listarStock = async (req, res) => {
    try {
        const { id_local } = req.query;
        if(!id_local) return res.status(400).json({ success: false, message: "Falta id_local" });

        const stock = await IngredienteModel.listarStockPorLocal(id_local);
        res.json({ success: true, stock });

    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al listar stock" });
    }
};


// LISTAR SOLO EXTRAS (Frontend Cliente)
exports.listarExtras = async (req, res) => {
    try {
        const extras = await IngredienteModel.listarExtras();
        res.json({ success: true, ingredientes: extras });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al listar extras" });
    }
};