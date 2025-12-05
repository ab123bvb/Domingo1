document.addEventListener("DOMContentLoaded", () => {
    // Seguridad
    const usuario = JSON.parse(sessionStorage.getItem("usuarioSesion"));
    if (!usuario || usuario.rol !== 'admin') {
        window.location.href = "login.html";
        return;
    }
    
    cargarReservas();
    conectarSocket();
});

async function cargarReservas() {
    try {
        const res = await fetch('/api/reservas/listar_admin');
        const data = await res.json();
        const tbody = document.getElementById("tbodyReservas");
        tbody.innerHTML = "";

        if(data.reservas.length === 0) {
            // Ajustamos el colspan a 8 por la nueva columna
            tbody.innerHTML = `<tr><td colspan="8" class="text-muted py-5">No hay reservas registradas.</td></tr>`;
            return;
        }

        data.reservas.forEach(r => {
            const fechaFmt = new Date(r.fecha).toLocaleDateString('es-CL');
            
            // BADGE DE ESTADO
            let badgeEstado = "secondary";
            if(r.estado === 'confirmada') badgeEstado = "success";
            if(r.estado === 'pendiente') badgeEstado = "warning text-dark";
            if(r.estado === 'cancelada') badgeEstado = "danger";
            if(r.estado === 'finalizada') badgeEstado = "dark";

            //  BADGE DE TIPO CLIENTE (NUEVO)
            let badgeTipo = "";
            if (r.tipo_cliente === 'Usuario') {
                badgeTipo = `<span class="badge bg-primary"><i class="bi bi-person-check-fill"></i> Usuario</span>`;
            } else {
                badgeTipo = `<span class="badge bg-info text-dark"><i class="bi bi-person-x"></i> Invitado</span>`;
            }

            // BOTONES DE ACCIÓN
            let acciones = "";
            if(r.estado === 'pendiente') {
                acciones = `
                    <button class="btn btn-sm btn-success" onclick="cambiarEstado(${r.id_reserva}, 'confirmada')" title="Confirmar">
                        <i class="bi bi-check-lg"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger ms-1" onclick="cambiarEstado(${r.id_reserva}, 'cancelada')" title="Cancelar">
                        <i class="bi bi-x-lg"></i>
                    </button>
                `;
            } else if (r.estado === 'confirmada') {
                 acciones = `
                    <button class="btn btn-sm btn-outline-dark" onclick="cambiarEstado(${r.id_reserva}, 'finalizada')" title="Finalizar">
                        <i class="bi bi-check2-all"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger ms-1" onclick="cambiarEstado(${r.id_reserva}, 'cancelada')" title="Cancelar">
                        <i class="bi bi-x-lg"></i>
                    </button>
                `;
            } else {
                acciones = `<span class="text-muted small">-</span>`;
            }

            //  RENDERIZADO (Con la nueva columna Tipo en el medio)
            tbody.innerHTML += `
                <tr>
                    <td class="fw-bold">${fechaFmt}</td>
                    <td><span class="badge bg-light text-dark border">${r.hora}</span></td>
                    <td>Mesa ${r.numero_mesa} <small class="text-muted">(${r.cantidad_asientos}p)</small></td>
                    
                    <td class="fw-bold text-primary">${r.nombre_cliente}</td>
                    
                    <td>${badgeTipo}</td>
                    
                    <td><a href="tel:${r.telefono_contacto}" class="text-decoration-none">${r.telefono_contacto || '-'}</a></td>
                    <td><span class="badge bg-${badgeEstado}">${r.estado}</span></td>
                    <td>${acciones}</td>
                </tr>
            `;
        });
    } catch(e) { console.error(e); }
}

window.cambiarEstado = async (id, estado) => {
    const confirm = await Swal.fire({
        title: '¿Actualizar Reserva?',
        text: `Marcar como ${estado}`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Sí'
    });

    if(confirm.isConfirmed) {
        try {
            const res = await fetch('/api/reservas/estado', {
                method: 'PUT',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({ id_reserva: id, estado: estado })
            });
            const data = await res.json();
            // No necesitamos recargar aquí manualmante, el socket lo hará
            if(!data.success) {
                Swal.fire("Error", "No se pudo actualizar", "error");
            }
        } catch(e) { console.error(e); }
    }
};

// --- SOCKET PARA NOTIFICACIONES ---
function conectarSocket() {
    const socket = io();
    
    //  NUEVA RESERVA
    socket.on('nueva_reserva', (data) => {
        document.getElementById("audioNotificacion").play().catch(() => {});
        
        Swal.fire({
            position: 'top-end',
            icon: 'info',
            title: '¡Nueva Reserva!',
            text: `${data.cliente} - ${data.fecha} ${data.hora}`,
            showConfirmButton: false,
            timer: 5000,
            toast: true
        });
        cargarReservas();
    });

    // 2ACTUALIZACIÓN DE ESTADO 
    socket.on('actualizacion_reserva', (data) => {
        // data = { id: 1, estado: 'confirmada' }
        
        // Recargamos la tabla para ver el cambio de botón/color
        cargarReservas();

        // Feedback visual discreto
        const toast = Swal.mixin({
            toast: true, position: 'top-end', showConfirmButton: false, timer: 3000
        });
        
        if (data.estado === 'confirmada') {
            toast.fire({ icon: 'success', title: `Reserva #${data.id} confirmada` });
        } else if (data.estado === 'cancelada') {
            toast.fire({ icon: 'warning', title: `Reserva #${data.id} cancelada` });
        } else if (data.estado === 'finalizada') {
            toast.fire({ icon: 'info', title: `Reserva #${data.id} finalizada` });
        }
    });
}