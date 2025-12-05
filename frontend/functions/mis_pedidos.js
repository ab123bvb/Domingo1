// ==========================================
//   LÓGICA DE PEDIDOS + BOLETA 
// ==========================================

const usuario = JSON.parse(sessionStorage.getItem("usuarioSesion"));
let misPedidosIds = []; 
let listaPedidosGlobal = []; 

document.addEventListener("DOMContentLoaded", async () => {
    if (!usuario || !usuario.id_usuario) {
        window.location.href = "login.html";
        return;
    }

    await cargarMisPedidos();
    conectarSocketCliente();
});

// --- CARGAR PEDIDOS ---
async function cargarMisPedidos() {
    const contenedor = document.getElementById("contenedorHistorial");
    const loader = document.getElementById("loading");
    const msgVacio = document.getElementById("msgVacio");

    if(contenedor.innerHTML.trim() === "") loader.style.display = "block";

    try {
        const res = await fetch(`/api/pedidos/usuario/${usuario.id_usuario}`);
        const data = await res.json();
        
        loader.style.display = "none";

        if (data.pedidos.length === 0) {
            msgVacio.style.display = "block";
            return;
        }
        msgVacio.style.display = "none";

        // Guardamos los datos completos globalmente para usarlos en la boleta
        listaPedidosGlobal = data.pedidos;
        misPedidosIds = data.pedidos.map(p => String(p.id_pedido));
        
        contenedor.innerHTML = "";
        
        data.pedidos.forEach(p => {
            const fecha = new Date(p.fecha).toLocaleDateString('es-CL', {
                day: 'numeric', month: 'long', hour: '2-digit', minute:'2-digit'
            });
            const total = new Intl.NumberFormat('es-CL', {style: 'currency', currency: 'CLP'}).format(p.total);
            
           
            const detalleRaw = p.detalle_productos || ""; 
            const detalleVisual = detalleRaw ? detalleRaw.replace(/\|\d+(\.\d+)?/g, '') : "Ver detalle en boleta";

            // Estilos visuales
            let bordeClase = "border-left-warning"; 
            let badgeClase = "bg-warning text-dark";
            let icono = "bi-fire";

            if(p.estado === 'Recibido' || p.estado === 'Pendiente') {
                bordeClase = "border-secondary"; badgeClase = "bg-secondary text-white"; icono = "bi-hourglass-top";
            } else if (p.estado === 'En camino') {
                bordeClase = "border-primary"; badgeClase = "bg-primary"; icono = "bi-scooter";
            } else if(p.estado === 'Entregado') {
                bordeClase = "border-left-success"; badgeClase = "bg-success"; icono = "bi-check-circle-fill";
            } else if(p.estado === 'Cancelado') {
                bordeClase = "border-left-danger"; badgeClase = "bg-danger"; icono = "bi-x-circle-fill";
            }

            // Botones Extra (Confirmar/Cancelar)
            let botonesExtra = "";
            if (p.estado === 'Pendiente') {
                botonesExtra = `
                    <button class="btn btn-success btn-sm w-100 mb-2" onclick="confirmarPedidoHistorial(${p.id_pedido})">Confirmar Envío</button>
                    <button class="btn btn-outline-danger btn-sm w-100" onclick="cancelarPedidoHistorial(${p.id_pedido})">Cancelar</button>`;
            } else if (p.estado === 'Recibido') {
                botonesExtra = `<button class="btn btn-outline-danger btn-sm w-100 mb-2" onclick="cancelarPedidoHistorial(${p.id_pedido})">Cancelar Pedido</button>`;
            }

            contenedor.innerHTML += `
                <div class="col-md-6 col-lg-4 fade-in">
                    <div class="card card-pedido shadow-sm h-100 ${bordeClase}">
                        <div class="card-header bg-white d-flex justify-content-between align-items-center">
                            <span class="fw-bold text-primary">#${p.id_pedido}</span>
                            <span class="badge ${badgeClase}"><i class="bi ${icono}"></i> ${p.estado}</span>
                        </div>
                        
                        <div class="card-body d-flex flex-column">
                            <h5 class="card-title text-center fw-bold mb-3">${total}</h5>
                            
                            <div class="bg-light p-2 rounded border small mb-2 text-secondary flex-grow-1">
                                <i class="bi bi-basket2-fill"></i> ${detalleVisual}
                            </div>

                            <p class="card-text small text-muted mb-1"><i class="bi bi-geo-alt-fill"></i> ${p.direccion_entrega}</p>
                            <p class="card-text small text-muted mb-3">
                                <i class="bi bi-credit-card"></i> ${p.metodo_pago}
                                <span class="fw-bold text-${p.estado_de_pago === 'Pagado' ? 'success' : 'warning'}">(${p.estado_de_pago})</span>
                            </p>

                            <div class="mb-3">${botonesExtra}</div>
                            
                            <div class="mt-auto pt-3 border-top d-flex justify-content-between align-items-center">
                                <small class="text-muted"><i class="bi bi-calendar3"></i> ${fecha}</small>
                                
                                <button class="btn btn-sm btn-outline-dark" 
                                    onclick="verBoletaCompleta(${p.id_pedido})">
                                    <i class="bi bi-receipt"></i> Boleta
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        });

    } catch (error) {
        console.error(error);
        loader.style.display = "none";
    }
}

// --- SOCKET ---
function conectarSocketCliente() {
    const socket = io(); 
    socket.on('actualizacion_pedido', (data) => {
        if (misPedidosIds.some(id => String(id) === String(data.id))) {
            cargarMisPedidos();
            mostrarToastNotificacion(data.id, data.estado, data.tipo);
            if(navigator.vibrate) navigator.vibrate([200]);
        }
    });
}

function mostrarToastNotificacion(id, estado, tipoPedido) {
    let mensaje = `Nuevo estado: ${estado}`;
    let icono = 'info';
    switch (estado) {
        case 'En cocina': 
            mensaje = "¡Tu pedido se está preparando!"; 
                break;
        case 'Listo': 
            if (tipoPedido === 'Retiro en local' || tipoPedido === 'Para llevar') mensaje = "¡Listo para retirar!";
            else mensaje = "Listo para despacho.";
                break;
        case 'En camino': 
            mensaje = "¡El repartidor va en camino!"; 
            icono = 'success'; 
                break;
        case 'Entregado':
             mensaje = "Pedido entregado."; 
             icono = 'success';
                break;
        case 'Cancelado': 
            mensaje = "Pedido cancelado."; 
            icono = 'error'; 
                break;
    }
    Swal.mixin({toast: true, position: 'top-end', showConfirmButton: false, timer: 10000}).fire({ icon: icono, title: `Pedido #${id}`, text: mensaje });
}

// --- ACCIONES ---
window.confirmarPedidoHistorial = async (id) => {
    try {
        const res = await fetch('/api/pedidos/confirmar', {
            method: 'PUT', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ id_pedido: id })
        });
        const data = await res.json();
        if (data.success) { Swal.fire("Enviado", "Tu pedido ha entrado a cocina.", "success"); cargarMisPedidos(); }
    } catch(e) { console.error(e); }
};

window.cancelarPedidoHistorial = async (id) => {
    const confirm = await Swal.fire({title: '¿Cancelar?', icon: 'warning', showCancelButton: true, confirmButtonColor: '#d33', confirmButtonText: 'Sí, cancelar'});
    if (confirm.isConfirmed) {
        try {
            const res = await fetch('/api/pedidos/cancelar', {
                method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ id_pedido: id })
            });
            const data = await res.json();
            if (data.success) { Swal.fire("Cancelado", "Pedido anulado.", "success"); cargarMisPedidos(); } 
            else { Swal.fire("Lo sentimos", data.message, "error"); }
        } catch (e) { console.error(e); }
    }
};

window.verBoletaCompleta = function(idPedido) {
    //  Buscamos el pedido completo en la variable global
    const pedido = listaPedidosGlobal.find(p => p.id_pedido === idPedido);

    if (!pedido) {
        Swal.fire("Error", "No se encontraron los datos del pedido.", "error");
        return;
    }

    let itemsParaBoleta = [];
    let costoEnvio = (pedido.tipo_pedido === 'Domicilio') ? 1500 : 0;

    // Verificamos si tenemos la lista detallada de items (debería venir del backend si hiciste el JOIN)
    if (pedido.items && Array.isArray(pedido.items) && pedido.items.length > 0) {
        itemsParaBoleta = pedido.items.map(item => ({
            cantidad: item.cantidad,
            nombre: item.nombre_comida || item.nombre || "Item", 
            precio: item.precio_unitario,
            observacion: item.observacion 
        }));

    } else if (pedido.detalle_productos) {
        
        const partes = pedido.detalle_productos.split(', ');
        itemsParaBoleta = partes.map(parte => {
            const [info, precioStr] = parte.split('|'); 
            const splitX = info.split('x ');
            let cantidad = 1;
            let nombre = info;
            if (splitX.length >= 2) {
                cantidad = parseInt(splitX[0]);
                nombre = splitX[1];
            }
            return {
                cantidad: cantidad,
                nombre: nombre,
                precio: parseInt(precioStr || 0),
                observacion: "" 
            };
        });
    }

    // Preparamos datos finales
    const boletaData = {
        id_pedido: pedido.id_pedido,
        fecha: new Date(pedido.fecha),
        nombre_cliente: usuario.nombre + " " + (usuario.apellido || ""),
        total: parseInt(pedido.total),
        costo_envio: costoEnvio,
        items: itemsParaBoleta // Enviamos la lista preparada
    };
    
    // Llamamos a la función global del PDF
    if(window.generarBoletaPDF) {
        generarBoletaPDF(boletaData);
    } else {
        console.error("Falta la librería o función generarBoletaPDF");
        Swal.fire("Error", "No se pudo generar el PDF.", "error");
    }
};


window.descargarBoletaHistorial = function(id, total, fecha, tipo, detalleTexto) {
    verBoletaCompleta(id); 
};