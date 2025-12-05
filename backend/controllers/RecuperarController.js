const UsuarioModel = require('../models/UsuarioModel');
const AdminModel = require('../models/AdminModel');
const DeliveryModel = require('../models/DeliveryModel');

exports.verificarRutCorreo = async (req, res) => {
  const { rut, email } = req.body;

  if (!rut || !email) {
    return res.status(400).json({ success: false, message: 'RUT y correo son obligatorios' });
  }

  try {
    const coincidencias = [];

    const usuario = await UsuarioModel.buscarPorRutYCorreo(rut, email);
    if (usuario) coincidencias.push('usuario');

    const admin = await AdminModel.buscarPorRutYCorreo(rut, email);
    if (admin) coincidencias.push('admin');

    const delivery = await DeliveryModel.buscarPorRutYCorreo(rut, email);
    if (delivery) coincidencias.push('delivery');

    if (coincidencias.length === 0) {
      return res.status(404).json({ success: false, message: 'No se encontró ninguna cuenta con ese RUT y correo.' });
    }

    // Si hay más de un rol, se los devolvemos al frontend
    if (coincidencias.length > 1) {
      return res.json({ success: true, multiple: true, roles: coincidencias });
    }

    // Si hay solo uno, lo devolvemos también
    return res.json({ success: true, multiple: false, roles: coincidencias });

  } catch (error) {
    console.error('Error en verificación:', error);
    res.status(500).json({ success: false, message: 'Error del servidor' });
  }
};


exports.actualizarContrasena = async (req, res) => {
  const { rut, email, nuevaPassword, rol } = req.body;

  if (!rut || !email || !nuevaPassword || !rol) {
    return res.status(400).json({ success: false, message: 'Faltan campos obligatorios' });
  }

  try {
    let actualizado = false;

    if (rol === 'usuario') actualizado = await UsuarioModel.actualizarPasswordPorCorreo(rut, email, nuevaPassword);
    if (rol === 'admin') actualizado = await AdminModel.actualizarPasswordPorCorreo(rut, email, nuevaPassword);
    if (rol === 'delivery') actualizado = await DeliveryModel.actualizarPasswordPorCorreo(rut, email, nuevaPassword);

    if (actualizado) {
      return res.json({ success: true, message: 'Contraseña actualizada correctamente' });
    } else {
      return res.status(404).json({ success: false, message: 'No se encontró el registro especificado' });
    }
  } catch (error) {
    console.error('Error al actualizar contraseña:', error);
    res.status(500).json({ success: false, message: 'Error del servidor' });
  }
};
