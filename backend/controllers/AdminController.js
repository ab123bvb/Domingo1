const AdminModel = require('../models/AdminModel');

// ============================================================
//   Registrar nuevo Administrador
// ============================================================
exports.registrarAdmin = async (req, res) => {
  const { id_local, rut, nombre, apellido, direccion, email, password } = req.body;

  // Validación básica
  if (!id_local || !rut || !nombre || !apellido || !direccion || !email || !password) {
    return res.status(400).json({ 
      success: false, 
      message: 'Faltan campos obligatorios. Asegúrate de seleccionar un local.'
    });
  }

  try {
    // Verificar si el RUT ya existe
    const existeRut = await AdminModel.existeAdminRut(rut);
    if (existeRut) {
      return res.status(400).json({
        success: false,
        message: 'Ya existe un administrador con ese RUT.'
      });
    }

    // Verificar si el correo ya existe
    const existeEmail = await AdminModel.existeAdminEmail(email);
    if (existeEmail) {
      return res.status(400).json({
        success: false,
        message: 'Ya existe ese email, usa otro.'
      });
    }

    // Crear administrador con el id_local enviado desde frontend
    const id = await AdminModel.crearAdmin(id_local, rut, nombre, apellido, direccion, email, password);

    res.json({
      success: true,
      message: 'Administrador registrado correctamente',
      id,
      nombre,
      rol: 'admin'
    });

    console.log(`Administrador registrado: ${nombre} (${email}) en local ID ${id_local}`);
  } catch (error) {
    console.error('Error al registrar administrador:', error);
    res.status(500).json({ success: false, error: 'Error del servidor' });
  }
};

// ============================================================
//   Obtener lista de locales disponibles
// ============================================================
exports.obtenerLocales = async (req, res) => {
  try {
    const locales = await AdminModel.obtenerLocales();
    res.json({ success: true, locales });
  } catch (error) {
    console.error('Error al obtener locales:', error);
    res.status(500).json({ success: false, message: 'Error al obtener los locales' });
  }
};


exports.registrarLocal = async (req, res) => {
  const { nombre, direccion, ciudad, region } = req.body;

  if (!nombre || !direccion || !ciudad || !region) {
    return res.status(400).json({
      success: false,
      message: 'Todos los campos son obligatorios'
    });
  }

  try {
    const nuevoId = await AdminModel.crearLocal(nombre, direccion, ciudad, region);
    res.json({
      success: true,
      message: 'Local registrado correctamente',
      id_local: nuevoId
    });
  } catch (error) {
    console.error('Error al registrar local:', error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor al registrar el local'
    });
  }
};
