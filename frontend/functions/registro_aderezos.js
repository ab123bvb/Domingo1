document.addEventListener("DOMContentLoaded", () => {
    const usuario = JSON.parse(sessionStorage.getItem("usuarioSesion"));
    if (!usuario || usuario.rol !== 'admin') {
        window.location.href = "login.html";
        return;
    }
    cargarAderezos();
});

async function cargarAderezos() {
    try {
        const res = await fetch('/api/aderezos/listar');
        const data = await res.json();
        const tbody = document.getElementById("tbodyAderezos");
        tbody.innerHTML = "";

        if(data.aderezos.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" class="p-4 text-muted">Sin registros.</td></tr>`;
            return;
        }

        data.aderezos.forEach(a => {
            const img = a.ruta_imagen || "https://via.placeholder.com/50?text=Sin+Img";
            const precio = new Intl.NumberFormat('es-CL', {style: 'currency', currency: 'CLP'}).format(a.precio);
            const badge = a.disponible === 'Disponible' ? 'bg-success' : 'bg-secondary';

            tbody.innerHTML += `
                <tr>
                    <td><img src="${img}" width="50" height="50" class="rounded border"></td>
                    <td class="fw-bold">${a.nombre}</td>
                    <td>${a.unidad}</td>
                    <td class="text-primary fw-bold">${precio}</td>
                    <td>${a.stock}</td>
                    <td><span class="badge ${badge}">${a.disponible}</span></td>
                    <td>
                        <button class="btn btn-sm btn-warning me-1" onclick="editar(${a.id_aderezo})"><i class="bi bi-pencil"></i></button>
                        <button class="btn btn-sm btn-danger" onclick="eliminar(${a.id_aderezo})"><i class="bi bi-trash"></i></button>
                    </td>
                </tr>`;
        });
    } catch(e) { console.error(e); }
}

window.abrirModal = () => {
    document.getElementById("formAderezo").reset();
    document.getElementById("idAderezo").value = "";
    document.getElementById("rutaActual").value = "";
    document.getElementById("modalTitle").textContent = "Nuevo Aderezo";
    new bootstrap.Modal(document.getElementById('modalAderezo')).show();
};

document.getElementById("formAderezo").addEventListener("submit", async (e) => {
    e.preventDefault();
    
    const id = document.getElementById("idAderezo").value;
    const nombre = document.getElementById("nombre").value.trim();
    const unidad = document.getElementById("unidad").value.trim();
    const precio = document.getElementById("precio").value;
    const stock = document.getElementById("stock").value;
    const disponible = document.getElementById("disponible").value;

    // Validaciones
    if (!nombre || !unidad || !precio || !stock) {
        return Swal.fire("Atención", "Todos los campos son obligatorios", "warning");
    }
    if (parseFloat(precio) < 0 || parseInt(stock) < 0) {
        return Swal.fire("Error", "No use valores negativos", "error");
    }

    const formData = new FormData();
    formData.append("nombre", nombre);
    formData.append("unidad", unidad);
    formData.append("precio", precio);
    formData.append("stock", stock);
    formData.append("disponible", disponible);
    formData.append("ruta_actual", document.getElementById("rutaActual").value);
    
    const file = document.getElementById("imagen").files[0];
    if(file) formData.append("imagen", file);

    const url = id ? `/api/aderezos/actualizar/${id}` : '/api/aderezos/crear';
    const method = id ? 'PUT' : 'POST';

    try {
        Swal.fire({title: 'Guardando...', didOpen: () => Swal.showLoading()});
        const res = await fetch(url, { method: method, body: formData });
        const data = await res.json();
        
        if(data.success) {
            bootstrap.Modal.getInstance(document.getElementById('modalAderezo')).hide();
            cargarAderezos();
            Swal.fire("Éxito", data.message, "success");
        } else {
            Swal.fire("Error", data.message, "error");
        }
    } catch(e) { console.error(e); Swal.fire("Error", "Fallo de conexión", "error"); }
});

window.editar = async (id) => {
    const res = await fetch(`/api/aderezos/${id}`);
    const data = await res.json();
    if(data.success) {
        const a = data.item;
        document.getElementById("idAderezo").value = a.id_aderezo;
        document.getElementById("nombre").value = a.nombre;
        document.getElementById("unidad").value = a.unidad;
        document.getElementById("precio").value = a.precio;
        document.getElementById("stock").value = a.stock;
        document.getElementById("disponible").value = a.disponible;
        document.getElementById("rutaActual").value = a.ruta_imagen;
        
        document.getElementById("modalTitle").textContent = "Editar Aderezo";
        new bootstrap.Modal(document.getElementById('modalAderezo')).show();
    }
};

window.eliminar = async (id) => {
    if(confirm("¿Eliminar permanentemente?")) {
        await fetch(`/api/aderezos/eliminar/${id}`, {method: 'DELETE'});
        cargarAderezos();
    }
};