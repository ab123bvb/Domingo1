const EstadisticaModel = require('../models/EstadisticaModel');

exports.obtenerDashboard = async (req, res) => {
    try {
        // Ejecutamos todas las consultas en paralelo para mayor velocidad
        const [kpis, ventasDia, productosTop, metodosPago] = await Promise.all([
            EstadisticaModel.obtenerKpisGenerales(),
            EstadisticaModel.obtenerVentasPorDia(),
            EstadisticaModel.obtenerProductosTop(),
            EstadisticaModel.obtenerMetodosPago()
        ]);

        // Calcular "Día con más ventas" y "Producto Estrella" para mostrarlos en texto
        let mejorDia = "Sin datos";
        let productoEstrella = "Sin datos";

        if (ventasDia.length > 0) {
            // Ordenar para encontrar el mayor
            const topDia = [...ventasDia].sort((a, b) => b.total - a.total)[0];
            mejorDia = topDia.dia; 
        }

        if (productosTop.length > 0) {
            productoEstrella = productosTop[0].nombre;
        }

        res.json({
            success: true,
            data: {
                kpis,
                ventasDia,
                productosTop,
                metodosPago,
                resumen: { mejorDia, productoEstrella }
            }
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al cargar estadísticas" });
    }
};