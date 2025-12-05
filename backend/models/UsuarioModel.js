const db = require('../config/database');


exports.existeUsuarioRut = async (rut) => {
  const connection = await db.getConnection();
  const [rows] = await connection.query(
    'SELECT id_usuario FROM usuarios WHERE rut = ?',
    [rut]
  );
  return rows.length > 0;
};

exports.existeUsuarioEmail = async (email) => {
  const connection = await db.getConnection();
  const [rows] = await connection.query(
    'SELECT id_usuario FROM usuarios WHERE email = ?',
    [email]
  );
  return rows.length > 0;
};


exports.crearUsuario = async (rut, nombre, apellido, direccion, email, password) => {
  const connection = await db.getConnection();
  const [result] = await connection.query(
    'INSERT INTO usuarios (rut, nombre, apellido, direccion, email, password) VALUES (?, ?, ?, ?, ?, ?)',
    [rut, nombre, apellido, direccion, email, password]
  );
  return result.insertId; // retorna el id del nuevo usuario
};


exports.buscarPorEmail = async (email) => {
  const connection = await db.getConnection();
  const [rows] = await connection.query(
    'SELECT * FROM usuarios WHERE email = ? LIMIT 1',
    [email]
  );
  return rows[0]; // retorna el usuario encontrado o undefined
};


// Buscar por RUT y correo
exports.buscarPorRutYCorreo = async (rut, email) => {
  const connection = await db.getConnection();
  const [rows] = await connection.query(
    'SELECT * FROM usuarios WHERE rut = ? AND email = ? LIMIT 1',
    [rut, email]
  );
  return rows[0];
};

// Actualizar contraseña
exports.actualizarPasswordPorCorreo = async (rut, email, nuevaPassword) => {
  const connection = await db.getConnection();
  const [result] = await connection.query(
    'UPDATE usuarios SET password = ? WHERE rut = ? AND email = ?',
    [nuevaPassword, rut, email]
  );
  return result.affectedRows > 0;
};

