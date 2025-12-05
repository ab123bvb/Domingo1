let itemsPromo = []; // Array temporal para guardar lo que agregas al combo
let catalogos = { comida: [], refresco: [], aderezo: [] };

document.addEventListener("DOMContentLoaded", async () => {
    // Seguridad
    const usuario = JSON.parse(sessionStorage.getItem("usuarioSesion"));
    if (!usuario || usuario.rol !== 'admin') { window.location.href = "login.html"; return; }

    await cargarCatalogos(); // Cargar listas para el select
    cargarPromociones(); // Cargar tabla principal
});

// 1. CARGAR DATOS AUXILIARES
async function cargarCatalogos() {
    try {
        const [resC, resR, resA] = await Promise.all([
            fetch('/api/comidas/listar'),
            fetch('/api/refrescos/listar'),
            fetch('/api/aderezos/listar')
        ]);
        
        const dataC = await resC.json();
        const dataR = await resR.json();
        const dataA = await resA.json();

        catalogos.comida = dataC.comidas || [];
        catalogos.refresco = dataR.refrescos || [];
        catalogos.aderezo = dataA.aderezos || [];

        cargarOpcionesItem(); // Llenar select inicial
    } catch(e) { console.error("Error cargando catálogos", e); }
}

// 2. DINAMISMO DEL SELECT
window.cargarOpcionesItem = () => {
    const tipo = document.getElementById("selectTipo").value;
    const selectProd = document.getElementById("selectProducto");
    const lista = catalogos[tipo];

    selectProd.innerHTML = "";
    lista.forEach(item => {
        // Usamos id_comida, id_refresco o id_aderezo dinámicamente
        const id = item.id_comida || item.id_refresco || item.id_aderezo;
        selectProd.innerHTML += `<option value="${id}">${item.nombre}</option>`;
    });
};

// 3. AGREGAR ITEM A LA LISTA TEMPORAL
window.agregarItemAlCombo = () => {
    const tipo = document.getElementById("selectTipo").value;
    const selectProd = document.getElementById("selectProducto");
    const idProd = selectProd.value;
    const nombreProd = selectProd.options[selectProd.selectedIndex].text;
    const cantidad = document.getElementById("cantidadItem").value;

    if(!idProd || cantidad < 1) return;

    itemsPromo.push({
        tipo: tipo, // 'comida', 'refresco', 'aderezo'
        id: idProd,
        nombre: nombreProd,
        cantidad: parseInt(cantidad)
    });

    renderItemsTabla();
};

function renderItemsTabla() {
    const tbody = document.getElementById("tbodyItems");
    tbody.innerHTML = "";
    
    if(itemsPromo.length === 0) {
        document.getElementById("msgVacioItems").style.display = "block";
        return;
    }
    document.getElementById("msgVacioItems").style.display = "none";

    itemsPromo.forEach((item, index) => {
        tbody.innerHTML += `
            <tr>
                <td><span class="badge bg-secondary">${item.tipo}</span></td>
                <td>${item.nombre}</td>
                <td class="fw-bold">${item.cantidad}</td>
                <td><button class="btn btn-link text-danger p-0" onclick="eliminarItem(${index})"><i class="bi bi-trash"></i></button></td>
            </tr>
        `;
    });
}

window.eliminarItem = (index) => {
    itemsPromo.splice(index, 1);
    renderItemsTabla();
};

// 4. GUARDAR PROMOCIÓN (SUBMIT)
window.guardarPromocion = async () => {
    const id = document.getElementById("idPromo").value;
    const nombre = document.getElementById("nombre").value;
    const descripcion = document.getElementById("descripcion").value;
    const precio = document.getElementById("precio").value;
    const disponible = document.getElementById("disponible").value;

    if(!nombre || !precio || itemsPromo.length === 0) {
        return Swal.fire("Atención", "Completa los datos y agrega al menos 1 producto.", "warning");
    }

    // Preparar estructura para backend
    // Convertimos el array plano 'itemsPromo' en el objeto estructurado que espera el modelo
    const itemsBackend = {
        comidas: itemsPromo.filter(i => i.tipo === 'comida'),
        refrescos: itemsPromo.filter(i => i.tipo === 'refresco'),
        aderezos: itemsPromo.filter(i => i.tipo === 'aderezo')
    };

    const formData = new FormData();
    formData.append("nombre", nombre);
    formData.append("descripcion", descripcion);
    formData.append("precio", precio);
    formData.append("disponible", disponible);
    formData.append("ruta_actual", document.getElementById("rutaActual").value);
    // Enviamos los items como JSON String
    formData.append("items_json", JSON.stringify(itemsBackend));

    const file = document.getElementById("imagen").files[0];
    if(file) formData.append("imagen", file);

    const url = id ? `/api/promociones/actualizar/${id}` : '/api/promociones/crear';
    const method = id ? 'PUT' : 'POST';

    try {
        Swal.fire({title:'Guardando...', didOpen:()=>Swal.showLoading()});
        const res = await fetch(url, { method: method, body: formData });
        const data = await res.json();

        if(data.success) {
            bootstrap.Modal.getInstance(document.getElementById('modalPromo')).hide();
            cargarPromociones();
            Swal.fire("Éxito", "Promoción guardada", "success");
        } else {
            Swal.fire("Error", data.message, "error");
        }
    } catch(e) { console.error(e); }
};

// 5. CARGAR LISTA PRINCIPAL
async function cargarPromociones() {
    const res = await fetch('/api/promociones/listar');
    const data = await res.json();
    const contenedor = document.getElementById("contenedorPromos");
    contenedor.innerHTML = "";

    data.promos.forEach(p => {
        const img = p.ruta_imagen || "https://via.placeholder.com/150";
        const precio = new Intl.NumberFormat('es-CL', {style:'currency', currency:'CLP'}).format(p.precio);
        
        contenedor.innerHTML += `
            <div class="col-md-6 col-lg-4">
                <div class="card h-100 shadow-sm">
                    <img src="${img}" class="card-img-top" style="height: 150px; object-fit: cover;">
                    <div class="card-body">
                        <h5 class="card-title fw-bold">${p.nombre}</h5>
                        <p class="text-primary fw-bold fs-5">${precio}</p>
                        <p class="small text-muted">${p.descripcion}</p>
                        <span class="badge bg-${p.disponible==='Disponible'?'success':'secondary'}">${p.disponible}</span>
                    </div>
                    <div class="card-footer bg-white text-end">
                        <button class="btn btn-warning btn-sm" onclick="editarPromo(${p.id_promocion})"><i class="bi bi-pencil"></i> Editar</button>
                        <button class="btn btn-danger btn-sm" onclick="eliminarPromo(${p.id_promocion})"><i class="bi bi-trash"></i></button>
                    </div>
                </div>
            </div>
        `;
    });
}

window.abrirModalPromo = () => {
    document.getElementById("formPromo").reset();
    document.getElementById("idPromo").value = "";
    document.getElementById("rutaActual").value = "";
    itemsPromo = []; // Limpiar items
    renderItemsTabla();
    new bootstrap.Modal(document.getElementById('modalPromo')).show();
};

window.editarPromo = async (id) => {
    try {
        const res = await fetch(`/api/promociones/${id}`);
        const data = await res.json();
        if(data.success) {
            const p = data.promo;
            document.getElementById("idPromo").value = p.id_promocion;
            document.getElementById("nombre").value = p.nombre;
            document.getElementById("descripcion").value = p.descripcion;
            document.getElementById("precio").value = p.precio;
            document.getElementById("disponible").value = p.disponible;
            document.getElementById("rutaActual").value = p.ruta_imagen;

            // Reconstruir items visuales
            itemsPromo = [];
            // Backend devuelve { items: { comidas: [], refrescos: [] ... } }
            if(p.items) {
                if(p.items.comidas) p.items.comidas.forEach(x => itemsPromo.push({ tipo:'comida', id:x.id, nombre:x.nombre, cantidad:x.cantidad }));
                if(p.items.refrescos) p.items.refrescos.forEach(x => itemsPromo.push({ tipo:'refresco', id:x.id, nombre:x.nombre, cantidad:x.cantidad }));
                if(p.items.aderezos) p.items.aderezos.forEach(x => itemsPromo.push({ tipo:'aderezo', id:x.id, nombre:x.nombre, cantidad:x.cantidad }));
            }
            renderItemsTabla();
            
            new bootstrap.Modal(document.getElementById('modalPromo')).show();
        }
    } catch(e) { console.error(e); }
};

window.eliminarPromo = async (id) => {
    if(confirm("¿Eliminar promo?")) {
        await fetch(`/api/promociones/eliminar/${id}`, {method:'DELETE'});
        cargarPromociones();
    }
};