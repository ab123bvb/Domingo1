const mysql = require('mysql2/promise');

class Database {
  constructor() {
    if (!Database.instance) {
      this.pool = mysql.createPool({
        host: 'localhost',
        user: 'root',
        password: 'marco001234',
        database: 'localcomidarapida',
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0
      });
      Database.instance = this;
      console.log('--- Conexión Base de Datos: MODO SIMPLE (Pool) ---');
    }
    return Database.instance;
  }

  async getConnection() {
    return this.pool;
  }
}

module.exports = new Database();