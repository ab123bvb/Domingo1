// backend/config/socket.js
const { Server } = require('socket.io');

let io;

const initSocket = (httpServer) => {
    io = new Server(httpServer, {
        cors: {
            origin: "*", // Ajustar en producción
            methods: ["GET", "POST"]
        }
    });

    io.on('connection', (socket) => {
        console.log('Cliente conectado al Socket:', socket.id);

        socket.on('disconnect', () => {
            console.log('Cliente desconectado');
        });
    });

    return io;
};

// Función para obtener la instancia desde los controladores
const getIO = () => {
    if (!io) {
        throw new Error("Socket.io no ha sido inicializado aún.");
    }
    return io;
};

module.exports = { initSocket, getIO };