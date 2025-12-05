const UsuarioModel = require('../models/UsuarioModel');
const AdminModel = require('../models/AdminModel');
const DeliveryModel = require('../models/DeliveryModel');
exports.loginGeneral = async (req, res) => {
  const { email, password } = req.body;

  try {
    const usuario = await UsuarioModel.buscarPorEmail(email);
    if (usuario && usuario.password === password) {
      return res.json({ 
        success: true, 
        message: 'Inicio de sesión exitoso',
        
        id_usuario: usuario.id_usuario, 
        nombre: usuario.nombre,
        apellido: usuario.apellido,    
        email: usuario.email,
        direccion: usuario.direccion,  
        rol: 'usuario' 
      });
    }
    
    const adminInactivo = await AdminModel.AdminInactivo(email);
    if (adminInactivo) {
      return res.status(400).json({
        success: false,
        message: 'Tu cuenta está deshabilitada. Contacta al Administrador',
        rol: 'admin'
      });
    }

    const admin = await AdminModel.buscarPorEmail(email);
    if (admin && admin.password === password) {
      return res.json({ 
        success: true, 
        message: 'Inicio de sesión exitoso',
        id_administrador: admin.id_administrador,
        id_local: admin.id_local,
        nombre: admin.nombre, 
        apellido: admin.apellido,
        email: admin.email,
        rol: 'admin' });
    }
    
    const deliveryInactivo = await DeliveryModel.DeliveryInactivo(email);
    if (deliveryInactivo) {
      return res.status(400).json({
        success: false,
        message: 'Tu cuenta está deshabilitada. Contacta al Administrador',
        rol: 'delivery'
      });
    }

    const delivery = await DeliveryModel.buscarPorEmail(email);
    if (delivery && delivery.password === password) {
      return res.json({ 
        success: true, 
        message: 'Inicio de sesión exitoso',
        id_delivery: delivery.id_delivery,
        nombre: delivery.nombre, 
        rol: 'delivery' });
    }

    return res.status(401).json({ success: false, message: 'Credenciales inválidas' });
  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({ success: false, message: 'Error del servidor' });
  }
};
