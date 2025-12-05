// ==========================================
//      LÓGICA DEL PANEL DE REPARTIDOR
// ==========================================

const usuario = JSON.parse(sessionStorage.getItem("usuarioSesion"));
// ID REAL (Blindaje)
const ID_REAL = usuario ? (usuario.id_delivery || usuario.id || usuario.id_usuario) : null;

document.addEventListener("DOMContentLoaded", () => {
    if (!usuario || usuario.rol !== 'delivery') {
        window.location.href = "login.html";
        return;
    }
    if (!ID_REAL) {
        Swal.fire("Error", "Sesión inválida.", "error").then(() => window.location.href = "login.html");
        return;
    }

    document.getElementById("lblNombre").textContent = usuario.nombre;
    
    sincronizarEstadoInicial();
    cargarMisPedidos();
    conectarSocket();
});

document.getElementById("btnLogout").addEventListener("click", () => {
    sessionStorage.removeItem("usuarioSesion");
    window.location.href = "login.html";
});

// ==========================================
// A. SINCRONIZAR ESTADO
// ==========================================
async function sincronizarEstadoInicial() {
    try {
        const res = await fetch(`/api/delivery/estado/${ID_REAL}`);
        const data = await res.json();
        if (data.success) actualizarVisualEstado(data.estado);
    } catch (error) { console.error(error); }
}

// ==========================================
// B. CONTROL DE ESTADO (Switch)
// ==========================================
const switchEstado = document.getElementById("switchEstado");
const lblEstado = document.getElementById("lblEstadoText");
const cardEstado = document.getElementById("cardEstadoVisual");

switchEstado.addEventListener('change', async (e) => {
    const nuevoEstado = e.target.checked ? 'Disponible' : 'Inactivo';
    try {
        const res = await fetch('/api/delivery/estado', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ id_delivery: ID_REAL, estado: nuevoEstado })
        });
        const data = await res.json();
        
        if(data.success) {
            actualizarVisualEstado(nuevoEstado);
        } else {
            e.target.checked = !e.target.checked;
            Swal.fire("Error", data.message, "error");
        }
    } catch(e) { 
        console.error(e);
        e.target.checked = !e.target.checked;
    }
});

function actualizarVisualEstado(estado) {
    if(estado === 'Disponible') {
        lblEstado.innerHTML = '<span class="text-success fw-bold">En línea (Esperando pedidos)</span>';
        cardEstado.classList.add("active");
        switchEstado.checked = true;
    } else if (estado === 'En reparto') {
        lblEstado.innerHTML = '<span class="text-primary fw-bold">En Reparto (Ocupado)</span>';
        cardEstado.classList.add("active");
        switchEstado.checked = true;
        switchEstado.disabled = true;
    } else {
        lblEstado.innerHTML = '<span class="text-secondary">Desconectado</span>';
        cardEstado.classList.remove("active");
        switchEstado.checked = false;
        switchEstado.disabled = false;
    }
}

// ==========================================
// C. CARGAR PEDIDOS (AQUÍ ESTÁ EL CAMBIO)
// ==========================================
async function cargarMisPedidos() {
    try {
        const res = await fetch(`/api/delivery/pedidos/${ID_REAL}`);
        const data = await res.json();
        
        const contenedor = document.getElementById("contenedorPedidos");
        contenedor.innerHTML = "";
        
        const badge = document.getElementById("badgeContador");
        if(badge) badge.textContent = data.pedidos.length;

        if(data.pedidos.length === 0) {
            contenedor.innerHTML = `
                <div class="text-center py-5 text-muted opacity-50">
                    <i class="bi bi-box2 display-1"></i>
                    <p class="mt-3">No tienes pedidos activos.</p>
                </div>`;
            return;
        }

        data.pedidos.forEach(p => {
            const totalFmt = new Intl.NumberFormat('es-CL', {style: 'currency', currency: 'CLP'}).format(p.total);
            
            // Alertas de Pago
            let alertaPago = "";
            if(p.estado_de_pago === 'Pagado') {
                alertaPago = `<div class="alert alert-success py-2 mb-2 small"><i class="bi bi-check-circle-fill"></i> <strong>PAGADO</strong>. Solo entregar.</div>`;
            } else if(p.metodo_pago === 'Efectivo') {
                alertaPago = `<div class="alert alert-warning py-2 mb-2 small"><i class="bi bi-cash-coin"></i> <strong>COBRAR: ${totalFmt}</strong> (Efectivo).</div>`;
            } else {
                alertaPago = `<div class="alert alert-info py-2 mb-2 small"><i class="bi bi-credit-card"></i> <strong>COBRAR: ${totalFmt}</strong> (Redcompra).</div>`;
            }

            // Botones Acción
            let btnAccion = "";
            
            if(p.estado === 'Listo') {
                // El pedido está asignado pero sigue en el local
                btnAccion = `
                    <button class="btn btn-warning w-100 py-3 btn-accion shadow-sm text-dark" 
                        onclick="cambiarEstadoPedido(${p.id_pedido}, 'En camino')">
                        <i class="bi bi-box-seam"></i> Retirar e Iniciar Viaje
                    </button>
                    <div class="text-center mt-2 small text-muted">
                        Dirígete al local para retirar el pedido.
                    </div>`;
            } else if (p.estado === 'En camino') {
                // El delivery ya lo retiró y va donde el cliente
                btnAccion = `
                    <button class="btn btn-success w-100 py-3 btn-accion shadow-sm" 
                        onclick="cambiarEstadoPedido(${p.id_pedido}, 'Entregado')">
                        <i class="bi bi-check-lg"></i> Confirmar Entrega
                    </button>
                    <div class="text-center mt-2 small text-muted">
                        Estás en ruta hacia el cliente.
                    </div>`;
            }

            // --- AQUÍ EL CAMBIO VISUAL ---
            // Quité el botón <a href="tel:..."> y dejé solo texto
            contenedor.innerHTML += `
                <div class="card card-pedido shadow-sm mb-3 bg-white">
                    <div class="card-body">
                        <div class="d-flex justify-content-between mb-2 border-bottom pb-2">
                            <span class="fw-bold text-primary">#${p.id_pedido}</span>
                            <span class="badge bg-dark">${p.estado}</span>
                        </div>
                        
                        <h6 class="fw-bold mb-1">${p.nombre_cliente}</h6>
                        
                        <div class="mb-3 text-secondary">
                            <p class="mb-1"><i class="bi bi-geo-alt-fill text-danger"></i> ${p.direccion_entrega}</p>
                            <p class="mb-0"><i class="bi bi-telephone-fill text-dark"></i> ${p.telefono_contacto || 'No registrado'}</p>
                        </div>

                        <div class="bg-light p-2 rounded mb-3 border small">
                            <strong>Detalle:</strong> ${p.detalle_productos}
                        </div>

                        ${alertaPago}
                        ${btnAccion}
                    </div>
                </div>
            `;
        });
    } catch(e) { console.error(e); }
}

// ==========================================
// D. CAMBIAR ESTADO PEDIDO
// ==========================================
window.cambiarEstadoPedido = async (idPedido, nuevoEstado) => {
    if(nuevoEstado === 'Entregado') {
        const confirm = await Swal.fire({
            title: '¿Confirmar Entrega?',
            text: "Finalizarás este pedido.",
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: 'Sí, entregado'
        });
        if(!confirm.isConfirmed) return;
    }

    try {
        const res = await fetch('/api/delivery/pedido/avanzar', {
            method: 'PUT',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ 
                id_pedido: idPedido, 
                nuevo_estado: nuevoEstado, 
                id_delivery: ID_REAL 
            })
        });
        const data = await res.json();
        
        if(data.success) {
            Swal.fire({icon:'success', title:'Actualizado', timer:1000, showConfirmButton:false});
            cargarMisPedidos();
            if(nuevoEstado === 'Entregado') sincronizarEstadoInicial();
            if(nuevoEstado === 'En camino') sincronizarEstadoInicial();
        }
    } catch(e) { console.error(e); }
};

function conectarSocket() {
    const socket = io();
    socket.on('actualizacion_pedido', () => {
        cargarMisPedidos();
        sincronizarEstadoInicial();
    });
}