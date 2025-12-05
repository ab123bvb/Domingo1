const ComidaModel = require('../models/ComidaModel');

// Registrar comida
exports.registrarComida = async (req, res) => {
  const { id_local, id_categoria, nombre, descripcion, precio_venta, estado } = req.body;

  let ruta_imagen = null;
  if (req.file) ruta_imagen = "/uploads/comidas/" + req.file.filename;

  if (!id_local || !id_categoria || !nombre || !descripcion || !precio_venta) {
    return res.status(400).json({ success: false, message: 'Datos incompletos.' });
  }

  try {
    const id = await ComidaModel.registrarComida(
      id_local, id_categoria, nombre, descripcion, precio_venta, ruta_imagen, estado || "Activo"
    );

    res.json({ success: true, id });

  } catch (error) {
    console.error('Error registrando comida:', error);
    res.status(500).json({ success: false, message: 'Error del servidor' });
  }
};

// Listar comidas
exports.listarComidas = async (req, res) => {
  try {
    const comidas = await ComidaModel.listarComidas();
    res.json({ success: true, comidas });

  } catch (error) {
    console.error('Error al listar comidas:', error);
    res.status(500).json({ success: false, message: 'Error del servidor' });
  }
};

// Obtener comida por ID con JOIN
exports.obtenerComidaPorId = async (req, res) => {
  try {
    const comida = await ComidaModel.obtenerComidaPorId(req.params.id);

    if (!comida)
      return res.status(404).json({ success: false, message: 'Comida no encontrada' });

    res.json({ success: true, comida });

  } catch (error) {
    console.error('Error al obtener comida:', error);
    res.status(500).json({ success: false, message: 'Error del servidor' });
  }
};

// Actualizar comida
exports.actualizarComida = async (req, res) => {
  const { id_categoria, nombre, descripcion, precio_venta, estado, ruta_actual } = req.body;

  // Mantener ruta actual si no se sube nueva imagen
  let ruta_imagen = ruta_actual;

  if (req.file) ruta_imagen = "/uploads/comidas/" + req.file.filename;

  try {
    const ok = await ComidaModel.actualizarComida(
      req.params.id, id_categoria, nombre, descripcion, precio_venta, ruta_imagen, estado
    );

    res.json({ success: ok });

  } catch (error) {
    console.error('Error actualizando comida:', error);
    res.status(500).json({ success: false, message: 'Error del servidor' });
  }
};

// Cambiar estado
exports.cambiarEstado = async (req, res) => {
  const { estado } = req.body;

  try {
    const ok = await ComidaModel.cambiarEstado(req.params.id, estado);

    res.json({
      success: ok,
      message: ok ? 'Estado actualizado correctamente' : 'No se pudo actualizar'
    });

  } catch (error) {
    console.error('Error al cambiar estado:', error);
    res.status(500).json({ success: false, message: 'Error del servidor' });
  }
};


exports.guardarReceta = async (req, res) => {
  try {
    const { id_comida, ingredientes } = req.body;

    // Validación básica
    if (!id_comida || !Array.isArray(ingredientes)) {
      return res.status(400).json({ 
        success: false, 
        message: "Faltan datos: id_comida o array de ingredientes" 
      });
    }

    // Llamada al Modelo (tal cual como lo definimos arriba)
    await ComidaModel.guardarReceta(id_comida, ingredientes);

    res.json({ success: true, message: "Receta guardada correctamente" });

  } catch (error) {
    console.error("Error guardando receta:", error);
    res.status(500).json({ success: false, message: "Error interno del servidor" });
  }
};

exports.obtenerReceta = async (req, res) => {
  try {
    const { id } = req.params; // ID de la comida
    
    const receta = await ComidaModel.obtenerReceta(id);
    
    res.json({ success: true, receta: receta });

  } catch (error) {
    console.error("Error obteniendo receta:", error);
    res.status(500).json({ success: false, message: "Error obteniendo receta" });
  }
};