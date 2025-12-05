const CajaModel = require('../models/CajaModel');

exports.obtenerResumen = async (req, res) => {
    const { id_local } = req.params;
    try {
        const totales = await CajaModel.obtenerTotalesActuales(id_local);
        res.json({ success: true, totales });
    } catch (error) {
        res.status(500).json({ success: false, message: "Error calculando caja" });
    }
};

exports.cerrarCaja = async (req, res) => {
    const { id_local, id_admin, monto_retirado, observaciones } = req.body;
    
    try {
        // Obtenemos los datos frescos de la BD
        const totales = await CajaModel.obtenerTotalesActuales(id_local);
        
        // Convertimos a números para evitar errores
        const saldoInicial = parseFloat(totales.saldo_inicial || 0);
        const ventaEfectivo = parseFloat(totales.total_efectivo || 0);
        const ventaSistema = parseFloat(totales.total_sistema || 0);
        const retiro = parseFloat(monto_retirado || 0);

        // REALIZAMOS LOS CÁLCULOS CORRECTOS
        // Total Global = Todo lo que vendí hoy (Sistema + Efectivo) + Lo que tenía de ayer?
        // Generalmente "Venta Total" es solo lo de hoy. Pero para cuadrar caja física necesitamos el inicial.
        
        //  Total Venta del Día (Solo informativo de productividad)
        const totalVentaDia = ventaSistema + ventaEfectivo;

        //Dinero Físico Total en la caja antes del retiro
        const dineroFisicoDisponible = saldoInicial + ventaEfectivo;

        // Cuánto queda para mañana (Lo que tenías físico - lo que sacas)
        const totalEnCaja = dineroFisicoDisponible - retiro;

        // Guardamos
        const idCierre = await CajaModel.guardarCierre({
            id_local,
            id_admin,
            saldo_inicial: saldoInicial,
            total_sistema: ventaSistema,
            total_efectivo: ventaEfectivo,
            monto_retirado: retiro,
            total_global: totalVentaDia, // Guardamos cuánto se vendió hoy
            total_en_caja: totalEnCaja,  // Guardamos cuánto quedó físicamente (Ej correcto: 20.000)
            observaciones
        });

        // Enviamos los datos calculados de vuelta para el PDF
        const datosParaPDF = {
            ...totales,
            total_global: totalVentaDia,
            total_en_caja: totalEnCaja
        };

        res.json({ success: true, message: "Caja cerrada correctamente", id_cierre: idCierre, totales: datosParaPDF });

    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: "Error al cerrar caja" });
    }
};

exports.listarHistorial = async (req, res) => {
    const { id_local } = req.params;
    try {
        const cierres = await CajaModel.listarCierres(id_local);
        res.json({ success: true, cierres });
    } catch (error) {
        res.status(500).json({ success: false, message: "Error listando cierres" });
    }
};