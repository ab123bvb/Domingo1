const StockLocalModel = require('../models/StockLocalModel');

// Asignar o actualizar stock
exports.asignarStock = async (req, res) => {
  try {
    const { id_local, id_ingrediente, stock } = req.body;

    if (!id_local || !id_ingrediente || stock === undefined) {
      return res.status(400).json({ success: false, message: 'Datos incompletos.' });
    }

    await StockLocalModel.asignarStock(id_local, id_ingrediente, Number(stock));
    return res.json({ success: true, message: 'Stock actualizado correctamente.' });
  } catch (err) {
    console.error('Error asignarStock:', err);
    return res.status(500).json({ success: false, message: 'Error del servidor.' });
  }
};

// Listar stock por local
exports.listarStockPorLocal = async (req, res) => {
  try {
    const { id_local } = req.query;
    if (!id_local) {
      return res.status(400).json({ success: false, message: 'Debe especificar un local.' });
    }

    const stock = await StockLocalModel.listarStockPorLocal(id_local);
    return res.json({ success: true, stock });
  } catch (err) {
    console.error('Error listarStockPorLocal:', err);
    return res.status(500).json({ success: false, message: 'Error del servidor.' });
  }
};
