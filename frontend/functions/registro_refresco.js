document.addEventListener("DOMContentLoaded", () => {
    // Seguridad: Solo admin
    const usuario = JSON.parse(sessionStorage.getItem("usuarioSesion"));
    if (!usuario || usuario.rol !== 'admin') {
        window.location.href = "login.html";
        return;
    }
    
    cargarRefrescos();
});

// --- CARGAR LISTA ---
async function cargarRefrescos() {
    try {
        const res = await fetch('/api/refrescos/listar');
        const data = await res.json();
        const tbody = document.getElementById("tbodyRefrescos");
        tbody.innerHTML = "";

        if(data.refrescos.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8" class="text-center p-4 text-muted">No hay refrescos registrados.</td></tr>`;
            return;
        }
        
        data.refrescos.forEach(r => {
            const img = r.ruta_imagen || "https://via.placeholder.com/50?text=Sin+Img";
            const precio = new Intl.NumberFormat('es-CL', {style: 'currency', currency: 'CLP'}).format(r.precio);
            
            // Badge de estado
            const badge = r.disponible === 'Disponible' ? 'bg-success' : 'bg-secondary';

            tbody.innerHTML += `
                <tr>
                    <td><img src="${img}" width="50" height="50" class="rounded border"></td>
                    <td class="fw-bold">${r.nombre}</td>
                    <td>${r.marca}</td>
                    <td>${r.volumen_ml}</td>
                    <td class="text-primary fw-bold">${precio}</td>
                    <td>${r.stock}</td>
                    <td><span class="badge ${badge}">${r.disponible}</span></td>
                    <td>
                        <button class="btn btn-sm btn-warning me-1" onclick="editar(${r.id_refresco})">
                            <i class="bi bi-pencil"></i>
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="eliminar(${r.id_refresco})">
                            <i class="bi bi-trash"></i>
                        </button>
                    </td>
                </tr>`;
        });
    } catch(e) { console.error(e); }
}

// --- ABRIR MODAL (LIMPIO) ---
window.abrirModal = () => {
    document.getElementById("formRefresco").reset();
    document.getElementById("idRefresco").value = "";
    document.getElementById("rutaActual").value = "";
    document.getElementById("modalTitle").textContent = "Nuevo Refresco";
    
    // Resetear validaciones visuales si usas bootstrap
    document.getElementById("formRefresco").classList.remove('was-validated');
    
    new bootstrap.Modal(document.getElementById('modalRefresco')).show();
};

// --- GUARDAR (CREAR / EDITAR) ---
document.getElementById("formRefresco").addEventListener("submit", async (e) => {
    e.preventDefault();

    // OBTENER VALORES
    const id = document.getElementById("idRefresco").value;
    const nombre = document.getElementById("nombre").value.trim();
    const marca = document.getElementById("marca").value.trim();
    const volumen = document.getElementById("volumen").value.trim();
    const precio = document.getElementById("precio").value;
    const stock = document.getElementById("stock").value;
    const disponible = document.getElementById("disponible").value;
    const rutaActual = document.getElementById("rutaActual").value;
    const fileInput = document.getElementById("imagen");

    // VALIDACIONES
    if (!nombre || !marca || !volumen || !precio || !stock) {
        return Swal.fire("Atención", "Todos los campos son obligatorios.", "warning");
    }

    if (parseFloat(precio) < 0) {
        return Swal.fire("Error", "El precio no puede ser negativo.", "error");
    }

    if (parseInt(stock) < 0) {
        return Swal.fire("Error", "El stock no puede ser negativo.", "error");
    }

    //  PREPARAR FORMDATA (Porque enviamos archivo)
    const formData = new FormData();
    formData.append("nombre", nombre);
    formData.append("marca", marca);
    formData.append("volumen_ml", volumen);
    formData.append("precio", precio);
    formData.append("stock", stock);
    formData.append("disponible", disponible);
    formData.append("ruta_actual", rutaActual); // Para mantener la imagen si no suben otra
    
    if(fileInput.files[0]) {
        formData.append("imagen", fileInput.files[0]);
    }

    // ENVIAR AL BACKEND
    const url = id ? `/api/refrescos/actualizar/${id}` : '/api/refrescos/crear';
    const method = id ? 'PUT' : 'POST';

    try {
        // Mostrar carga
        Swal.fire({title: 'Guardando...', didOpen: () => Swal.showLoading()});

        const res = await fetch(url, { method: method, body: formData });
        const data = await res.json();
        
        if(data.success) {
            bootstrap.Modal.getInstance(document.getElementById('modalRefresco')).hide();
            cargarRefrescos(); // Recargar tabla
            Swal.fire("Éxito", data.message, "success");
        } else {
            Swal.fire("Error", data.message || "No se pudo guardar", "error");
        }
    } catch(e) {
        console.error(e);
        Swal.fire("Error", "Fallo de conexión", "error");
    }
});

// --- CARGAR PARA EDITAR ---
window.editar = async (id) => {
    try {
        const res = await fetch(`/api/refrescos/${id}`);
        const data = await res.json();
        
        if(data.success) {
            const r = data.item;
            document.getElementById("idRefresco").value = r.id_refresco;
            document.getElementById("nombre").value = r.nombre;
            document.getElementById("marca").value = r.marca;
            document.getElementById("volumen").value = r.volumen_ml;
            document.getElementById("precio").value = r.precio;
            document.getElementById("stock").value = r.stock;
            document.getElementById("disponible").value = r.disponible;
            document.getElementById("rutaActual").value = r.ruta_imagen;
            
            document.getElementById("modalTitle").textContent = "Editar Refresco";
            new bootstrap.Modal(document.getElementById('modalRefresco')).show();
        }
    } catch(e) { console.error(e); }
};

// --- ELIMINAR ---
window.eliminar = async (id) => {
    const confirm = await Swal.fire({
        title: '¿Eliminar?',
        text: "No podrás deshacer esta acción",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Sí, eliminar',
        confirmButtonColor: '#d33'
    });

    if(confirm.isConfirmed) {
        try {
            const res = await fetch(`/api/refrescos/eliminar/${id}`, {method: 'DELETE'});
            const data = await res.json();
            if(data.success) {
                cargarRefrescos();
                Swal.fire("Eliminado", "El registro ha sido borrado.", "success");
            } else {
                Swal.fire("Error", "No se pudo eliminar", "error");
            }
        } catch(e) { console.error(e); }
    }
};