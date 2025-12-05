const db = require('../config/database');

// ============================================================
//   VALIDACIONES DE EXISTENCIA
// ============================================================

// Verificar si un admin ya existe por RUT
exports.existeAdminRut = async (rut) => {
  const connection = await db.getConnection();
  const [rows] = await connection.query(
    'SELECT id_administrador FROM administrador WHERE rut = ?',
    [rut]
  );
  return rows.length > 0;
};

// Verificar si un admin ya existe por EMAIL
exports.existeAdminEmail = async (email) => {
  const connection = await db.getConnection();
  const [rows] = await connection.query(
    'SELECT id_administrador FROM administrador WHERE email = ?',
    [email]
  );
  return rows.length > 0;
};

// Verificar si un admin está inactivo
exports.AdminInactivo = async (email) => {
  const connection = await db.getConnection();
  const [rows] = await connection.query(
    'SELECT id_administrador FROM administrador WHERE email = ? AND estado = "Inactivo"',
    [email]
  );
  return rows.length > 0;
};

// ============================================================
//   CREAR ADMINISTRADOR
// ============================================================

exports.crearAdmin = async (id_local, rut, nombre, apellido, direccion, email, password) => {
  const connection = await db.getConnection();
  const [result] = await connection.query(
    `INSERT INTO administrador 
     (id_local, rut, nombre, apellido, direccion, email, password)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id_local, rut, nombre, apellido, direccion, email, password]
  );
  return result.insertId;
};

// ============================================================
//   BÚSQUEDAS
// ============================================================

// Buscar admin por email (para login general)
exports.buscarPorEmail = async (email) => {
  const connection = await db.getConnection();
  const [rows] = await connection.query(
    'SELECT * FROM administrador WHERE email = ? LIMIT 1',
    [email]
  );
  return rows[0];
};

// Buscar admin por RUT y correo (para recuperar contraseña)
exports.buscarPorRutYCorreo = async (rut, email) => {
  const connection = await db.getConnection();
  const [rows] = await connection.query(
    'SELECT * FROM administrador WHERE rut = ? AND email = ? LIMIT 1',
    [rut, email]
  );
  return rows[0];
};

// ============================================================
//   ACTUALIZAR DATOS
// ============================================================

// Actualizar contraseña por RUT y correo
exports.actualizarPasswordPorCorreo = async (rut, email, nuevaPassword) => {
  const connection = await db.getConnection();
  const [result] = await connection.query(
    'UPDATE administrador SET password = ? WHERE rut = ? AND email = ?',
    [nuevaPassword, rut, email]
  );
  return result.affectedRows > 0;
};

// ============================================================
//   OBTENER LISTA DE LOCALES DISPONIBLES
// ============================================================

exports.obtenerLocales = async () => {
  const connection = await db.getConnection();
  const [rows] = await connection.query(
    'SELECT id_local, nombre, direccion, ciudad FROM local'
  );
  return rows;
};


exports.crearLocal = async (nombre, direccion, ciudad, region) => {
  const connection = await db.getConnection();
  const [result] = await connection.query(
    'INSERT INTO local (nombre, direccion, ciudad, region) VALUES (?, ?, ?, ?)',
    [nombre, direccion, ciudad, region]
  );
  return result.insertId;
};
