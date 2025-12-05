const MesaModel = require('../models/MesaModel');

exports.listar = async (req, res) => {
    try {
        const mesas = await MesaModel.listarMesas();
        res.json({ success: true, mesas });
    } catch (error) {
        res.status(500).json({ success: false, message: "Error al listar mesas" });
    }
};

exports.guardar = async (req, res) => {
    const { id_local, numero, cantidad_asientos, id_mesa } = req.body;

    // Validación de campos vacíos
    if (!id_local || !numero || !cantidad_asientos) {
        return res.status(400).json({ success: false, message: "Datos incompletos" });
    }

    try {
        // Verificamos si el número ya existe en este local
        const existe = await MesaModel.existeNumeroEnLocal(id_local, numero, id_mesa);
        
        if (existe) {
            return res.status(400).json({ 
                success: false, 
                message: `La Mesa N° ${numero} ya existe en este local.` 
            });
        }

        //  Guardar o Actualizar
        if (id_mesa) {
            await MesaModel.actualizarMesa(id_mesa, { id_local, numero, cantidad_asientos });
            res.json({ success: true, message: "Mesa actualizada correctamente" });
        } else {
            await MesaModel.crearMesa({ id_local, numero, cantidad_asientos });
            res.json({ success: true, message: "Mesa creada correctamente" });
        }

    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al guardar mesa" });
    }
};
exports.eliminar = async (req, res) => {
    try {
        await MesaModel.eliminarMesa(req.params.id);
        res.json({ success: true, message: "Mesa eliminada" });
    } catch (error) {
        res.status(500).json({ success: false, message: "Error al eliminar" });
    }
};

exports.obtenerUno = async (req, res) => {
    try {
        const mesa = await MesaModel.obtenerPorId(req.params.id);
        res.json({ success: true, mesa });
    } catch (error) {
        res.status(500).json({ success: false, message: "Error al obtener mesa" });
    }
};