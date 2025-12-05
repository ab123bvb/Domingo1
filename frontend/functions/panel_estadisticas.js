document.addEventListener("DOMContentLoaded", () => {
    // Seguridad
    const usuario = JSON.parse(sessionStorage.getItem("usuarioSesion"));
    if (!usuario || usuario.rol !== 'admin') {
        window.location.href = "login.html";
        return;
    }
    
    cargarDashboard();
});

async function cargarDashboard() {
    try {
        const res = await fetch('/api/estadisticas/dashboard');
        const respuesta = await res.json();
        
        if(respuesta.success) {
            const data = respuesta.data;

            // Llenar KPI Cards
            document.getElementById("kpiVentas").textContent = new Intl.NumberFormat('es-CL', {style: 'currency', currency: 'CLP'}).format(data.kpis.ventas_totales);
            document.getElementById("kpiPedidos").textContent = data.kpis.pedidos_completados;
            document.getElementById("kpiCancelados").textContent = data.kpis.pedidos_cancelados;
            document.getElementById("kpiProducto").textContent = data.resumen.productoEstrella;
            document.getElementById("kpiClientes").textContent = data.kpis.total_clientes;

            // Gráfico Ventas por Día (Línea)
            renderChartVentas(data.ventasDia);

            // Gráfico Métodos de Pago (Doughnut)
            renderChartPagos(data.metodosPago);

            // Gráfico Productos Top (Barra Horizontal)
            renderChartProductos(data.productosTop);
        }

    } catch(e) { console.error(e); }
}

function renderChartVentas(datos) {
    const ctx = document.getElementById('chartVentas').getContext('2d');
    
    new Chart(ctx, {
        type: 'line',
        data: {
            labels: datos.map(d => d.dia),
            datasets: [{
                label: 'Ventas ($)',
                data: datos.map(d => d.total),
                borderColor: '#0d6efd',
                backgroundColor: 'rgba(13, 110, 253, 0.1)',
                fill: true,
                tension: 0.4
            }]
        },
        options: { scales: { y: { beginAtZero: true } } }
    });
}

function renderChartPagos(datos) {
    const ctx = document.getElementById('chartPagos').getContext('2d');
    
    new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: datos.map(d => d.metodo_pago),
            datasets: [{
                data: datos.map(d => d.cantidad),
                backgroundColor: ['#198754', '#0d6efd', '#ffc107'], // Colores: Verde, Azul, Amarillo
            }]
        }
    });
}

function renderChartProductos(datos) {
    const ctx = document.getElementById('chartProductos').getContext('2d');
    
    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: datos.map(d => d.nombre),
            datasets: [{
                label: 'Unidades Vendidas',
                data: datos.map(d => d.cantidad_vendida),
                backgroundColor: '#fd7e14', // Naranja
                borderRadius: 5
            }]
        },
        options: { indexAxis: 'y' } // Barras horizontales
    });
}