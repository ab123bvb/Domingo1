const express = require('express');
const http = require('http'); 
const path = require('path');
const cors = require('cors');
const db = require('./config/database'); // Singleton
const { initSocket } = require('./config/socket'); 

// Importamos las rutas
const usuarioRoutes = require('./routes/UsuarioRoutes');
const adminRoutes = require('./routes/AdminRoutes');
const deliveryRoutes = require('./routes/DeliveryRoutes');
const loginRoutes = require('./routes/LoginRoutes');
const recuperarRoutes = require('./routes/RecuperarRoutes');
const ingredienteRoutes = require('./routes/IngredienteRoutes');
const stockLocalRoutes = require('./routes/StockLocalRoutes');
const ComidaRoutes = require("./routes/ComidaRoutes");
const CategoriaRoutes = require("./routes/CategoriaRoutes");
const LocalRoutes = require("./routes/LocalRoutes");
const pedidoRoutes = require('./routes/PedidoRoutes');
const historialRoutes = require('./routes/HistorialRoutes');
const mesaRoutes = require('./routes/MesaRoutes');
const reservaRoutes = require('./routes/ReservaRoutes');
const cajaRoutes = require('./routes/CajaRoutes');
const refrescoRoutes = require('./routes/RefrescoRoutes');
const aderezoRoutes =  require('./routes/AderezoRoutes');
const promocionRoutes = require('./routes/PromocionRoutes');
const catalogoRoutes =  require('./routes/CatalogoRoutes');
const estadisticaRoutes =  require('./routes/EstadisticaRoutes');
const app = express();
const server = http.createServer(app); 
const PORT = 8888;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());

// Servir frontend
app.use(express.static(path.join(__dirname, '..', 'frontend')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Inicializar Socket.io
initSocket(server); 

// Rutas principales
app.use('/api/usuarios', usuarioRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/delivery', deliveryRoutes);
app.use('/api', loginRoutes);
app.use('/api', recuperarRoutes);
app.use('/api/ingredientes', ingredienteRoutes);
app.use('/api/stock', stockLocalRoutes);
app.use("/api/comidas", ComidaRoutes);
app.use("/api/categorias", CategoriaRoutes);
app.use("/api/local", LocalRoutes);
app.use('/api/pedidos', pedidoRoutes);
app.use('/api/historial', historialRoutes);
app.use('/api/mesas', mesaRoutes);
app.use('/api/reservas', reservaRoutes);
app.use('/api/caja', cajaRoutes);
app.use('/api/refrescos', refrescoRoutes );
app.use('/api/aderezos', aderezoRoutes);
app.use('/api/promociones', promocionRoutes);
app.use('/api/catalogo', catalogoRoutes);
app.use('/api/estadisticas', estadisticaRoutes);

// Ruta raíz para frontend
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

// Verificar conexión a la base de datos
(async () => {
  try {
    const connection = await db.getConnection(); 
    await connection.query('SELECT 1');
    console.log('Conectado correctamente a MySQL');
  } catch (err) {
    console.error('Error conectando a MySQL:', err);
    // No detenemos el proceso, solo avisamos del error
  }
})();

// Iniciar servidor
server.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
  console.log(`WebSockets activos`);
});