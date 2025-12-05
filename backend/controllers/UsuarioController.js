const UsuarioModel = require('../models/UsuarioModel');

// Registrar usuario
exports.registrarUsuario = async (req, res) => {
  const { rut, nombre, apellido, direccion, email, password } = req.body;

  if (!rut || !nombre || !apellido || !direccion || !email || !password) {
    return res.status(400).json({ success: false, message: 'Faltan campos obligatorios' });
  }

  try {
     const existeRut = await UsuarioModel.existeUsuarioRut(rut);
        if (existeRut) {
          return res.status(400).json({
            success: false,
            message: 'Ya existe un usuario con ese RUT.'
          });
        }
    
        const existeEmail = await UsuarioModel.existeUsuarioEmail(email);
        if (existeEmail) {
          return res.status(400).json({
            success: false,
            message: 'Ya existe ese email, usa otro.'
          });
        }

    const id = await UsuarioModel.crearUsuario(rut, nombre, apellido, direccion, email, password);
    res.json({
      success: true,
      message: 'Usuario registrado correctamente',
      id,
      nombre,
      rol: 'usuario'
    });
    console.log(`Usuario registrado: ${nombre} (${email})`);
  } catch (error) {
    console.error('Error al registrar usuario:', error);
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

