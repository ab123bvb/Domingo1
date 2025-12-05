document.addEventListener("DOMContentLoaded", () => {
    // Seguridad
    const usuario = JSON.parse(sessionStorage.getItem("usuarioSesion"));
    if (!usuario || usuario.rol !== 'admin') {
        window.location.href = "login.html";
        return;
    }
    
    cargarMesas();
    cargarLocalesSelect();
});

async function cargarMesas() {
    try {
        const res = await fetch('/api/mesas/listar');
        const data = await res.json();
        const tbody = document.getElementById("tbodyMesas");
        tbody.innerHTML = "";

        if(data.mesas.length === 0) {
            tbody.innerHTML = `<tr><td colspan="4" class="text-muted p-4">No hay mesas registradas.</td></tr>`;
            return;
        }

        data.mesas.forEach(m => {
            tbody.innerHTML += `
                <tr>
                    <td class="fw-bold text-primary">${m.nombre_local}</td>
                    <td><span class="badge bg-dark fs-6">Mesa ${m.numero}</span></td>
                    <td>${m.cantidad_asientos} <i class="bi bi-person-fill"></i></td>
                    <td>
                        <button class="btn btn-sm btn-warning me-1" onclick="editarMesa(${m.id_mesa})"><i class="bi bi-pencil"></i></button>
                        <button class="btn btn-sm btn-danger" onclick="eliminarMesa(${m.id_mesa})"><i class="bi bi-trash"></i></button>
                    </td>
                </tr>
            `;
        });
    } catch(e) { console.error(e); }
}

// Cargar Select de Locales (Reutilizando API de locales)
async function cargarLocalesSelect() {
    try {
        const res = await fetch('/api/local/listar');
        const data = await res.json();
        const select = document.getElementById("selectLocal");
        select.innerHTML = '<option value="">Seleccione un local...</option>';
        
        data.locales.forEach(l => {
            select.innerHTML += `<option value="${l.id_local}">${l.nombre} - ${l.direccion} - ${l.ciudad}</option>`;
        });
    } catch(e) { console.error(e); }
}

// Abrir Modal (Limpio)
window.abrirModalMesa = function() {
    document.getElementById("idMesa").value = "";
    document.getElementById("formMesa").reset();
    document.getElementById("modalTitulo").textContent = "Nueva Mesa";
    new bootstrap.Modal(document.getElementById('modalMesa')).show();
};

// Guardar (Crear o Editar)
window.guardarMesa = async function() {
    const idMesa = document.getElementById("idMesa").value;
    const datos = {
        id_local: document.getElementById("selectLocal").value,
        numero: document.getElementById("numMesa").value,
        cantidad_asientos: document.getElementById("cantAsientos").value,
        id_mesa: idMesa // Si va vacío es crear, si tiene dato es editar
    };

    if(!datos.id_local || !datos.numero || !datos.cantidad_asientos) {
        return Swal.fire("Error", "Completa todos los campos", "warning");
    }

    try {
        const res = await fetch('/api/mesas/guardar', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(datos)
        });
        const data = await res.json();

        if(data.success) {
            bootstrap.Modal.getInstance(document.getElementById('modalMesa')).hide();
            cargarMesas();
            Swal.fire("Éxito", data.message, "success");
        } else {
            Swal.fire("Error", data.message, "error");
        }
    } catch(e) { console.error(e); }
};

// Cargar datos para Editar
window.editarMesa = async function(id) {
    try {
        const res = await fetch(`/api/mesas/${id}`);
        const data = await res.json();
        
        if(data.success) {
            const m = data.mesa;
            document.getElementById("idMesa").value = m.id_mesa;
            document.getElementById("selectLocal").value = m.id_local;
            document.getElementById("numMesa").value = m.numero;
            document.getElementById("cantAsientos").value = m.cantidad_asientos;
            
            document.getElementById("modalTitulo").textContent = "Editar Mesa";
            new bootstrap.Modal(document.getElementById('modalMesa')).show();
        }
    } catch(e) { console.error(e); }
};

// Eliminar
window.eliminarMesa = async function(id) {
    const confirm = await Swal.fire({
        title: '¿Eliminar mesa?',
        text: "No podrás deshacer esto.",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        confirmButtonText: 'Sí, eliminar'
    });

    if(confirm.isConfirmed) {
        try {
            const res = await fetch(`/api/mesas/eliminar/${id}`, { method: 'DELETE' });
            const data = await res.json();
            if(data.success) {
                cargarMesas();
                Swal.fire("Eliminado", "La mesa ha sido eliminada.", "success");
            }
        } catch(e) { console.error(e); }
    }
};