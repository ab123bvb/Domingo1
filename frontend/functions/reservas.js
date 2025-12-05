// ==========================================
//      LÓGICA DE RESERVAS (USUARIO)
// ==========================================

const usuario = JSON.parse(sessionStorage.getItem("usuarioSesion"));

document.addEventListener("DOMContentLoaded", () => {
    // Cargar locales para el select
    cargarLocales();
    
    // Configurar input de fecha (Mínimo hoy)
    configurarFechas();

    // Si cambia de pestaña a "Mis Reservas", cargar la lista
    const tabMis = document.getElementById('mis-tab');
    if(tabMis) {
        tabMis.addEventListener('shown.bs.tab', cargarMisReservas);
    }

    // CONECTAR SOCKET 
    conectarSocketReservas();
});

// ---  CARGAR DATOS INICIALES ---
async function cargarLocales() {
    try {
        const res = await fetch('/api/local/listar');
        const data = await res.json();
        const select = document.getElementById("selectLocal");
        select.innerHTML = '';
        data.locales.forEach(l => {
            select.innerHTML += `<option value="${l.id_local}">${l.nombre} - ${l.direccion} - ${l.ciudad}</option>`;
        });
    } catch(e) { console.error(e); }
}

function configurarFechas() {
    const inputFecha = document.getElementById("inputFecha");
    const hoy = new Date();
    const formatoHoy = hoy.toISOString().split('T')[0];
    inputFecha.min = formatoHoy; 
    inputFecha.value = formatoHoy;
}

// ---  BUSCAR DISPONIBILIDAD ---
const formBuscar = document.getElementById("formBuscarMesa");
if(formBuscar) {
    formBuscar.addEventListener("submit", async (e) => {
        e.preventDefault();
        
        const idLocal = document.getElementById("selectLocal").value;
        const fecha = document.getElementById("inputFecha").value;
        const hora = document.getElementById("selectHora").value;

        try {
            Swal.fire({title:'Buscando mesas...', didOpen: () => Swal.showLoading()});
            
            const res = await fetch('/api/reservas/disponibilidad', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({ id_local: idLocal, fecha, hora })
            });
            const data = await res.json();
            Swal.close();

            const divResultados = document.getElementById("resultadosMesas");
            divResultados.innerHTML = "";

            if (data.mesas.length === 0) {
                divResultados.innerHTML = `<div class="alert alert-warning text-center w-100">No hay mesas disponibles en este horario.</div>`;
                return;
            }

            data.mesas.forEach(m => {
                divResultados.innerHTML += `
                    <div class="col-md-4 col-lg-3">
                        <div class="card shadow-sm h-100 text-center border-primary">
                            <div class="card-body">
                                <h5 class="card-title display-6 text-primary"><i class="bi bi-aspect-ratio"></i> ${m.numero}</h5>
                                <p class="text-muted">Capacidad: ${m.cantidad_asientos} pers.</p>
                                <button class="btn btn-primary w-100" onclick="reservarMesa(${m.id_mesa})">
                                    Reservar Mesa
                                </button>
                            </div>
                        </div>
                    </div>
                `;
            });

        } catch(e) { console.error(e); }
    });
}

// --- ACCIÓN: RESERVAR MESA (INVITADO Y USUARIO)---
window.reservarMesa = async (idMesa) => {
    const fecha = document.getElementById("inputFecha").value;
    const hora = document.getElementById("selectHora").value;

    // Pre-llenado de datos (Si existe usuario, usamos sus datos, si no, vacío)
    const preNombre = usuario ? (usuario.nombre + " " + (usuario.apellido || "")) : "";
    const preTelefono = usuario ? (usuario.telefono || "") : "";

    // HTML Dinámico para la alerta
    // Si es invitado, el input de nombre es editable. Si es usuario, es solo lectura (estético).
    const htmlFormulario = `
        <p class="mb-3">Mesa para el <strong>${fecha}</strong> a las <strong>${hora}</strong></p>
        
        <div class="text-start">
            <label class="form-label small fw-bold">Nombre de la Reserva:</label>
            <input id="swal-input-nombre" class="form-control mb-2" placeholder="Tu nombre" value="${preNombre}" ${usuario ? 'readonly style="background-color:#e9ecef;"' : ''}>
            
            <label class="form-label small fw-bold">Teléfono de contacto:</label>
            <input id="swal-input-tel" class="form-control" placeholder="+569..." value="${preTelefono}">
        </div>
    `;

    const { value: formValues } = await Swal.fire({
        title: 'Confirmar Reserva',
        html: htmlFormulario,
        focusConfirm: false,
        showCancelButton: true,
        confirmButtonText: 'Reservar',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#198754',
        preConfirm: () => {
            const nombre = document.getElementById('swal-input-nombre').value.trim();
            const tel = document.getElementById('swal-input-tel').value.trim();
            
            if (!nombre || !tel) {
                Swal.showValidationMessage('Nombre y teléfono son obligatorios');
                return false;
            }
            return { nombre, tel };
        }
    });

    if (!formValues) return;

    // Preparar datos para backend
    const datos = {
        id_usuario: usuario ? (usuario.id_usuario || usuario.id) : null, // Null si es invitado
        nombre_cliente: formValues.nombre,
        telefono_contacto: formValues.tel,
        id_mesa: idMesa,
        id_local: document.getElementById("selectLocal").value,
        fecha: fecha,
        hora: hora
    };

    try {
        Swal.fire({ title: 'Reservando...', didOpen: () => Swal.showLoading() });
        
        const res = await fetch('/api/reservas/crear', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(datos)
        });
        const data = await res.json();

        if (data.success) {
            // Lógica de éxito
            if (usuario) {
                // Si es usuario, lo mandamos a su historial
                Swal.fire("¡Reservada!", "Tu mesa está lista. Revisa la pestaña 'Mis Reservas'.", "success");
                document.getElementById("resultadosMesas").innerHTML = ""; 
                const tabBtn = document.getElementById('mis-tab');
                const tab = new bootstrap.Tab(tabBtn);
                tab.show();
                cargarMisReservas();
            } else {
                // Si es INVITADO, solo le mostramos éxito (no tiene historial)
                Swal.fire("¡Reservada!", "Te esperamos. Recuerda tu fecha y hora.", "success");
                document.getElementById("resultadosMesas").innerHTML = ""; 
            }
        } else {
            Swal.fire("Error", data.message, "error");
        }
    } catch(e) { console.error(e); }
};

// --- CARGAR MIS RESERVAS ---
async function cargarMisReservas() {
    if (!usuario) return;
    
    try {
        const idUser = usuario.id_usuario || usuario.id;
        const res = await fetch(`/api/reservas/usuario/${idUser}`);
        const data = await res.json();
        const contenedor = document.getElementById("contenedorMisReservas");
        contenedor.innerHTML = "";

        if (data.reservas.length === 0) {
            contenedor.innerHTML = `<p class="text-center w-100 text-muted">No tienes reservas activas.</p>`;
            return;
        }

        data.reservas.forEach(r => {
            const fechaFmt = new Date(r.fecha).toLocaleDateString('es-CL');
            
            let botones = "";
            let badgeColor = "secondary";

            if (r.estado === 'pendiente') {
                badgeColor = "warning text-dark";
                botones = `
                    <button class="btn btn-success btn-sm me-2" onclick="cambiarEstadoReserva(${r.id_reserva}, 'confirmada')">Confirmar Asistencia</button>
                    <button class="btn btn-outline-danger btn-sm" onclick="cambiarEstadoReserva(${r.id_reserva}, 'cancelada')">Cancelar</button>
                `;
            } else if (r.estado === 'confirmada') {
                badgeColor = "success";
                botones = `
                    <small class="text-success fw-bold me-3"><i class="bi bi-check-all"></i> Confirmada</small>
                    <button class="btn btn-outline-danger btn-sm" onclick="cambiarEstadoReserva(${r.id_reserva}, 'cancelada')">Cancelar</button>
                `;
            } else if (r.estado === 'cancelada') {
                badgeColor = "danger";
                botones = `<span class="text-muted small">Reserva anulada</span>`;
            } else {
                badgeColor = "dark"; 
                botones = `<span class="text-muted small">Finalizada (Gracias por venir)</span>`;
            }

            contenedor.innerHTML += `
                <div class="col-md-6">
                    <div class="card shadow-sm border-start border-5 border-${badgeColor === 'warning text-dark' ? 'warning' : (badgeColor === 'success' ? 'success' : 'secondary')}">
                        <div class="card-body">
                            <div class="d-flex justify-content-between align-items-start">
                                <div>
                                    <h5 class="card-title fw-bold text-primary mb-0">Mesa ${r.numero_mesa}</h5>
                                    <small class="text-muted">${r.nombre_local}</small>
                                </div>
                                <span class="badge bg-${badgeColor}">${r.estado}</span>
                            </div>
                            
                            <div class="my-3">
                                <p class="mb-1"><i class="bi bi-geo-alt-fill"></i> ${r.direccion || 'Dirección no disponible'}</p>
                                <p class="mb-1"><i class="bi bi-calendar-event"></i> <strong>Fecha:</strong> ${fechaFmt}</p>
                                <p class="mb-1"><i class="bi bi-clock"></i> <strong>Hora:</strong> ${r.hora}</p>
                            </div>

                            <div class="border-top pt-3 text-end">
                                ${botones}
                            </div>
                        </div>
                    </div>
                </div>
            `;
        });
    } catch(e) { console.error(e); }
}

// --- CAMBIAR ESTADO (Usuario) ---
window.cambiarEstadoReserva = async (id, estado) => {
    let mensajeConfirm = estado === 'cancelada' ? '¿Seguro que deseas cancelar?' : '¿Confirmar tu asistencia?';
    
    const confirm = await Swal.fire({
        title: mensajeConfirm,
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Sí',
        cancelButtonText: 'No'
    });

    if (!confirm.isConfirmed) return;

    try {
        const res = await fetch('/api/reservas/estado', {
            method: 'PUT',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ id_reserva: id, estado: estado })
        });
        const data = await res.json();
        
        if (data.success) {
            // No necesitamos recargar aquí, el socket lo hará por nosotros
            // Pero dejamos el swal de éxito
            Swal.fire("Actualizado", `Reserva ${estado}`, "success");
        } else {
            Swal.fire("Error", "No se pudo actualizar", "error");
        }
    } catch(e) { console.error(e); }
};

// --- SOCKET REALTIME ---
function conectarSocketReservas() {
    const socket = io();

    socket.on('actualizacion_reserva', (data) => {
        // Si el admin (u otro dispositivo) cambia el estado, recargamos mi lista
        console.log("Actualización reserva recibida:", data);
        cargarMisReservas();
        
        if(navigator.vibrate) navigator.vibrate(200);
    });
}