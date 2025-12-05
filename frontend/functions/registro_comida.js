// =======================================================
//               VARIABLES GLOBALES
// =======================================================
let modoEdicion = false;
let idEnEdicion = null;
let idComidaReceta = null; // Para saber a qué comida le estamos editando la receta
let listaIngredientesTemp = []; // Array temporal de la receta

let modoVista = "tabla"; // "tabla" | "cards"
let tablaListadoDT = null; // Instancia DataTables
let listadoInicializado = false;

// Guardamos los datos originales para poder filtrar las cards
let todasLasComidas = []; 


// =================
//    INICIO 
// =================
document.addEventListener("DOMContentLoaded", async () => {

    await cargarLocalesCRUD();
    await cargarCategoriasCRUD();

    // Formulario CRUD
    document.getElementById("formComida").addEventListener("submit", guardarComida);
    document.getElementById("btnCancelarEdicion").addEventListener("click", cancelarEdicion);
    document.getElementById("imagen").addEventListener("change", previewImagen);

    // Configurar Buscador Global (Evento Input)
    document.getElementById("inputBuscadorGlobal").addEventListener("keyup", function() {
        const termino = this.value.toLowerCase();
        
        if (modoVista === "tabla" && tablaListadoDT) {
            // Si es tabla, usamos el buscador nativo de DataTables
            tablaListadoDT.search(termino).draw();
        } else {
            // Si son cards, filtramos manualmente
            renderizarCards(termino);
        }
    });

    // Configurar Botones de Exportación (Click)
    // Usamos delegación de eventos o seleccionamos todos
    document.querySelectorAll('.btn-exportar').forEach(btn => {
        btn.addEventListener('click', function() {
            const tipo = this.getAttribute('data-type');
            if (modoVista === "tabla" && tablaListadoDT) {
                // Disparar la acción oculta de DataTables
                tablaListadoDT.button(`.buttons-${tipo}`).trigger();
            } else {
                Swal.fire("Atención", "La exportación solo está disponible en vista de tabla.", "info");
            }
        });
    });

    // Inicializar Listado
    inicializarListadoAvanzado();
});


// ===========================
//  PREVIEW DE IMAGEN CRUD 
// ============================
function previewImagen() {
    const file = this.files[0];
    const preview = document.getElementById("previewImagen");
    if (file) {
        preview.src = URL.createObjectURL(file);
        preview.style.display = "block";
    } else {
        preview.style.display = "none";
    }
}


// =============================
//  CARGAR DATA AUXILIAR  
// ============================
async function cargarLocalesCRUD() {
    try {
        const res = await fetch("/api/local/listar");
        const data = await res.json();
        const select = document.getElementById("id_local");
        
        select.innerHTML = '<option value="">Seleccione un local...</option>';
        
        data.locales.forEach(l => {
            select.innerHTML += `<option value="${l.id_local}">${l.nombre} - ${l.direccion} - ${l.ciudad}</option>`;
        });
    } catch (err) {}
}

async function cargarCategoriasCRUD() {
    try {
        const res = await fetch("/api/categorias/listar");
        const data = await res.json();
        const select = document.getElementById("id_categoria");

        select.innerHTML = '<option value="">Seleccione una categoría...</option>';     

        data.categorias.forEach(cat => {
            select.innerHTML += `<option value="${cat.id_categoria}">${cat.nombre}</option>`;
        });
    } catch (err) {}
}


// ============================
//  REGISTRAR / ACTUALIZAR  
// ============================
async function guardarComida(e) {
    e.preventDefault();

    // Obtener valores para validar
    const idLocal = document.getElementById("id_local").value;
    const idCategoria = document.getElementById("id_categoria").value;
    const nombre = document.getElementById("nombre").value.trim();
    const precio = document.getElementById("precio_venta").value;

    
    // Validar Local (Que no esté en "Seleccione...")
    if (idLocal === "" || !idLocal) {
        return Swal.fire({
            icon: 'warning',
            title: 'Falta el Local',
            text: 'Por favor selecciona un local de la lista.',
            // Esto hace que la alerta se enfoque visualmente cerca del input si es posible
            target: document.getElementById("id_local") 
        });
    }

    // Validar Categoría (Que no esté en "Seleccione...")
    if (idCategoria === "" || !idCategoria) {
        return Swal.fire({
            icon: 'warning',
            title: 'Falta la Categoría',
            text: 'Debes asignar una categoría al producto.',
            target: document.getElementById("id_categoria")
        });
    }
    // Validar Textos y Números
    if (!nombre || !precio) {
         return Swal.fire("Atención", "Completa el nombre y el precio de venta.", "warning");
    }
    
    if (parseFloat(precio) < 0) {
        return Swal.fire("Error", "El precio no puede ser negativo.", "error");
    }

    // --- PREPARAR DATOS ---
    const formData = new FormData();
    formData.append("id_local", idLocal);
    formData.append("id_categoria", idCategoria);
    formData.append("nombre", nombre);
    formData.append("descripcion", document.getElementById("descripcion").value.trim());
    formData.append("precio_venta", precio);
    formData.append("estado", document.getElementById("estado").value);
    
    const rutaActual = document.getElementById("ruta_actual").value;
    if (rutaActual) formData.append("ruta_actual", rutaActual);

    const fileImagen = document.getElementById("imagen").files[0];
    if (fileImagen) formData.append("imagen", fileImagen);

    // --- CONFIGURAR ENVÍO (CREAR O EDITAR) ---
    let url = "/api/comidas/registrar";
    let method = "POST";

    if (modoEdicion) {
        url = `/api/comidas/actualizar/${idEnEdicion}`;
        method = "PUT";
    }

    // --- ENVIAR AL BACKEND ---
    try {
        // Mostrar loading
        Swal.fire({title: 'Guardando...', didOpen: () => Swal.showLoading()});

        const res = await fetch(url, { method, body: formData });
        const data = await res.json();

        if (data.success) {
            Swal.fire({ 
                icon: "success", 
                title: modoEdicion ? "Comida actualizada" : "Comida registrada",
                timer: 1500,
                showConfirmButton: false
            });
            cancelarEdicion(); // Limpia el formulario y resetea variables
            await listarComidasListadoAvanzado(); // Refresca la tabla
        } else {
            Swal.fire("Error", data.message || "No se pudo guardar", "error");
        }
    } catch (err) { 
        console.error(err); 
        Swal.fire("Error", "Fallo de conexión con el servidor", "error");
    }
}

// ==============================
//   FUNCIONES AUXILIARES   
// ==============================
async function cargarEnFormulario(id) {
    try {
        const res = await fetch(`/api/comidas/${id}`);
        const data = await res.json();
        if (!data.success) return;
        const c = data.comida;

        modoEdicion = true;
        idEnEdicion = id;

        document.getElementById("id_local").value = c.id_local;
        document.getElementById("id_categoria").value = c.id_categoria;
        document.getElementById("nombre").value = c.nombre;
        document.getElementById("descripcion").value = c.descripcion;
        document.getElementById("precio_venta").value = c.precio_venta;
        document.getElementById("estado").value = c.estado;
        document.getElementById("ruta_actual").value = c.ruta_imagen || "";

        const preview = document.getElementById("previewImagen");
        if (c.ruta_imagen) {
            preview.src = c.ruta_imagen;
            preview.style.display = "block";
        } else {
            preview.style.display = "none";
        }

        document.getElementById("titulo-form").textContent = "Editar Comida";
        document.getElementById("btnSubmit").innerHTML = '<i class="bi bi-save"></i> Guardar cambios';
        document.getElementById("btnCancelarEdicion").style.display = "inline-block";
        new bootstrap.Tab(document.getElementById("tab-crud")).show();
    } catch (err) {}
}
window.cargarEnFormulario = cargarEnFormulario;

function cancelarEdicion() {
    modoEdicion = false;
    idEnEdicion = null;
    document.getElementById("formComida").reset();
    document.getElementById("previewImagen").style.display = "none";
    document.getElementById("btnCancelarEdicion").style.display = "none";
    document.getElementById("titulo-form").textContent = "Registrar Comida";
    document.getElementById("btnSubmit").innerHTML = '<i class="bi bi-save"></i> Registrar';
}

async function cambiarEstado(id, estadoActual) {
    const nuevo = estadoActual === "Activo" ? "No disponible" : "Activo";
    const confirm = await Swal.fire({
        title: `¿Cambiar a "${nuevo}"?`,
        icon: "question",
        showCancelButton: true
    });
    if (!confirm.isConfirmed) return;
    try {
        await fetch(`/api/comidas/estado/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ estado: nuevo })
        });
        await listarComidasListadoAvanzado();
        Swal.fire("Estado actualizado", "", "success");
    } catch (err) {}
}
window.cambiarEstado = cambiarEstado;


// =============================
//  LISTADO AVANZADO LÓGICA  
// =============================
function inicializarListadoAvanzado() {
    const tabListado = document.getElementById("tab-listado");
    
    tabListado.addEventListener("shown.bs.tab", async () => {
        if (!listadoInicializado) {
            await cargarLocalesListado();
            await cargarCategoriasListado();
            await listarComidasListadoAvanzado();
            listadoInicializado = true;
        } else {
            await listarComidasListadoAvanzado();
        }
    });

    document.getElementById("filtroLocalListado").addEventListener("change", listarComidasListadoAvanzado);
    document.getElementById("filtroCategoriaListado").addEventListener("change", listarComidasListadoAvanzado);

    document.getElementById("btnCambiarVista").addEventListener("click", () => {
        const btn = document.getElementById("btnCambiarVista");
        
        // Alternar modo
        if (modoVista === "tabla") {
            modoVista = "cards";
            btn.innerHTML = '<i class="bi bi-table"></i> Vista Tabla';
            
            document.getElementById("contenedorTablaListado").style.display = "none";
            document.getElementById("contenedorCardsListado").style.display = "flex";
            
            // Renderizar cards (con el filtro actual del buscador si hay texto)
            const textoBuscador = document.getElementById("inputBuscadorGlobal").value;
            renderizarCards(textoBuscador);

        } else {
            modoVista = "tabla";
            btn.innerHTML = '<i class="bi bi-grid-3x3-gap"></i> Vista Tarjetas';
            
            document.getElementById("contenedorTablaListado").style.display = "block";
            document.getElementById("contenedorCardsListado").style.display = "none";
            
            // Ajustar columnas de DataTables por si el resize afectó
            if(tablaListadoDT) tablaListadoDT.columns.adjust().draw();
        }
    });
}

async function cargarLocalesListado() {
    const select = document.getElementById("filtroLocalListado");
    select.innerHTML = `<option value="0">Todos</option>`;
    const res = await fetch("/api/local/listar");
    const data = await res.json();
    data.locales.forEach(l => select.innerHTML += `<option value="${l.id_local}">${l.nombre}</option>`);
}

async function cargarCategoriasListado() {
    const select = document.getElementById("filtroCategoriaListado");
    select.innerHTML = `<option value="0">Todas</option>`;
    const res = await fetch("/api/categorias/listar");
    const data = await res.json();
    data.categorias.forEach(c => select.innerHTML += `<option value="${c.id_categoria}">${c.nombre}</option>`);
}


// ===============================================
//   FUNCIÓN PRINCIPAL DE OBTENCIÓN DE DATOS 
// ===============================================
async function listarComidasListadoAvanzado() {
    try {
        const res = await fetch("/api/comidas/listar");
        const data = await res.json();
        let comidas = data.comidas;

        // Filtros de Selects (Local y Categoría)
        const fLocal = document.getElementById("filtroLocalListado").value;
        const fCat   = document.getElementById("filtroCategoriaListado").value;

        if (fLocal !== "0") comidas = comidas.filter(c => String(c.id_local) === fLocal);
        if (fCat   !== "0") comidas = comidas.filter(c => String(c.id_categoria) === fCat);

        // Guardamos en global para usar en renderizado de cards
        todasLasComidas = comidas;

        // 1. Renderizar Tabla (Siempre, aunque esté oculta, para tenerla lista)
        renderizarTabla(comidas);

        // 2. Si estamos en modo cards, renderizamos cards
        if (modoVista === "cards") {
            renderizarCards(document.getElementById("inputBuscadorGlobal").value);
        }

    } catch (err) {
        console.error(err);
    }
}


// =========================
//   RENDERIZAR TABLA 
// ========================
function renderizarTabla(datos) {
    // Destruir si existe para evitar conflictos
    if ($.fn.DataTable.isDataTable('#tablaListado')) {
        $('#tablaListado').DataTable().destroy();
    }

    const tbody = document.getElementById("tbodyListado");
    tbody.innerHTML = "";

    datos.forEach(c => {
        const img = c.ruta_imagen || "https://via.placeholder.com/50";
        tbody.innerHTML += `
            <tr>
                <td><img src="${img}" width="50" class="rounded"></td>
                <td>${c.nombre}</td>
                <td>${c.categoria}</td>
                <td>${c.id_local}</td>
                <td>$${Number(c.precio_venta).toFixed(2)}</td>
                <td><span class="badge bg-${c.estado === "Activo" ? "success" : "secondary"}">${c.estado}</span></td>
                <td>
                    <button class="btn btn-dark btn-sm text-white me-1" 
                        onclick="gestionarReceta(${c.id_comida}, '${c.nombre}', null, '${c.ruta_imagen || ""}')" 
                        title="Configurar Receta">
                        <i class="bi bi-list-check"></i>
                    </button>
                    <button class="btn btn-info btn-sm text-white me-1" onclick="verDetalles(${c.id_comida})" title="Ver Detalle">
                        <i class="bi bi-eye"></i>
                    </button>

                    <button class="btn btn-warning btn-sm me-1" onclick="cargarEnFormulario(${c.id_comida})" title="Editar">
                        <i class="bi bi-pencil"></i>
                    </button>
                    
                    <button class="btn btn-${c.estado === "Activo" ? "danger" : "success"} btn-sm" onclick="cambiarEstado(${c.id_comida}, '${c.estado}')" title="Cambiar Estado">
                        <i class="bi bi-arrow-repeat"></i>
                    </button>
                </td>

            </tr>
        `;
    });

    // Inicializar DataTables SIN BOTONES EN EL DOM (dom: 'rtip')
    // Pero cargamos la librería de botones para poder invocarlos programáticamente
    tablaListadoDT = $('#tablaListado').DataTable({
        responsive: true,
        dom: 'rtip', // r=processing, t=table, i=info, p=pagination (SIN 'B' ni 'f')
        pageLength: 10,
        buttons: [ 'copy', 'excel', 'pdf', 'print' ], // Se inicializan en memoria
        language: {
            url: "https://cdn.datatables.net/plug-ins/1.13.6/i18n/es-ES.json"
        }
    });
}


// =======================================================
// ============   RENDERIZAR CARDS (Manual JS)   =========
// =======================================================
function renderizarCards(filtroTexto = "") {
    const cardsDiv = document.getElementById("contenedorCardsListado");
    cardsDiv.innerHTML = "";

    // Filtrar datos en memoria según el texto del buscador global
    const datosFiltrados = todasLasComidas.filter(c => 
        c.nombre.toLowerCase().includes(filtroTexto.toLowerCase()) ||
        c.categoria.toLowerCase().includes(filtroTexto.toLowerCase()) ||
        String(c.id_local).includes(filtroTexto)
    );

    if(datosFiltrados.length === 0) {
        cardsDiv.innerHTML = `<div class="col-12 text-center text-muted mt-4">No se encontraron resultados</div>`;
        return;
    }

    datosFiltrados.forEach(c => {
        const img = c.ruta_imagen || "https://via.placeholder.com/250";
        cardsDiv.innerHTML += `
            <div class="col-md-4 col-lg-3">
                <div class="card shadow card-hover h-100">
                    <img src="${img}" class="card-img-top" style="height:180px; object-fit:cover;">
                    <div class="card-body">
                        <h5 class="card-title text-truncate" title="${c.nombre}">${c.nombre}</h5>
                        <p class="mb-1 small text-muted"><i class="bi bi-tag"></i> ${c.categoria}</p>
                        <p class="mb-1 small text-muted"><i class="bi bi-shop"></i> Local: ${c.id_local}</p>
                        <h6 class="text-primary mt-3">$${Number(c.precio_venta).toFixed(2)}</h6>
                    </div>
                <div class="card-footer bg-white d-flex justify-content-between align-items-center">
                    <span class="badge bg-${c.estado === "Activo" ? "success" : "secondary"}">${c.estado}</span>
                    <div>
                        <button class="btn btn-outline-dark btn-sm me-1" 
                            onclick="gestionarReceta(${c.id_comida}, '${c.nombre}', null, '${c.ruta_imagen || ""}')" 
                            title="Receta">
                            <i class="bi bi-list-check"></i>
                        </button>
                        <button class="btn btn-outline-info btn-sm me-1" onclick="verDetalles(${c.id_comida})" title="Ver Detalle">
                            <i class="bi bi-eye"></i>
                        </button>

                        <button class="btn btn-outline-warning btn-sm me-1" onclick="cargarEnFormulario(${c.id_comida})">
                            <i class="bi bi-pencil-square"></i>
                        </button>
                        <button class="btn btn-outline-${c.estado === "Activo" ? "danger" : "success"} btn-sm"
                                onclick="cambiarEstado(${c.id_comida}, '${c.estado}')">
                            <i class="bi bi-power"></i>
                        </button>
                    </div>
                </div>
                </div>
            </div>
        `;
    });
}


// =======================================================
// ============   MODAL VISTA PREVIA   ===================
// =======================================================
async function verDetalles(id) {
    try {
        // Reutilizamos la API que ya tienes para obtener 1 comida
        const res = await fetch(`/api/comidas/${id}`);
        const data = await res.json();
        
        if (!data.success) return;

        const c = data.comida;
        const img = c.ruta_imagen || "https://via.placeholder.com/400";

        // Llenar campos del modal
        document.getElementById("verImagen").src = img;
        document.getElementById("verNombre").textContent = c.nombre;
        document.getElementById("verPrecio").textContent = `$${Number(c.precio_venta).toFixed(2)}`;
        document.getElementById("verCategoria").textContent = c.categoria; // Asegúrate que tu API devuelva el nombre, no solo el ID
        document.getElementById("verLocal").textContent = c.id_local;      // Igual aquí
        document.getElementById("verDescripcion").textContent = c.descripcion;
        
        // Estado (Color dinámico)
        const badge = document.getElementById("verEstado");
        badge.textContent = c.estado;
        badge.className = `badge fs-6 bg-${c.estado === "Activo" ? "success" : "secondary"}`;

        // Configurar botón de editar dentro del modal
        const btnEdit = document.getElementById("btnEditarDesdeModal");
        btnEdit.onclick = function() {
            // Ocultar modal actual
            const modal = bootstrap.Modal.getInstance(document.getElementById('modalVistaPrevia'));
            modal.hide();
            // Cargar en formulario
            cargarEnFormulario(c.id_comida);
        };

        // Mostrar Modal
        const modal = new bootstrap.Modal(document.getElementById('modalVistaPrevia'));
        modal.show();

    } catch (err) {
        console.error("Error al ver detalles:", err);
    }
}

// Hacerla global
window.verDetalles = verDetalles;


// =======================================================
//  LÓGICA DE RECETAS  
// =======================================================

// 1. Abrir el modal y preparar datos
// En functions/registro_comida.js

async function gestionarReceta(idComida, nombre, imagen, ruta_imagen) {
    idComidaReceta = idComida;
    listaIngredientesTemp = []; // Resetear lista temporal
    
    // UI Setup
    document.getElementById("recetaNombreComida").textContent = nombre;
    document.getElementById("recetaImagen").src = ruta_imagen || "https://via.placeholder.com/60";
    
    //  Cargar el Select de ingredientes (ya lo tienes funcionando)
    await cargarSelectIngredientes();

    // Cargar la receta existente desde el Backend (NUEVA RUTA)
    try {
        const resReceta = await fetch(`/api/comidas/receta/${idComida}`);
        const dataReceta = await resReceta.json();
        
        if (dataReceta.success && dataReceta.receta.length > 0) {
            // Asignamos lo que viene de BD a nuestra variable temporal
            listaIngredientesTemp = dataReceta.receta.map(item => ({
                id: item.id,          // El backend devuelve 'id' (alias de id_ingredientes)
                nombre: item.nombre,
                unidad: item.unidad,
                cantidad: item.cantidad
            }));
        }
    } catch(e) { 
        console.log("No hay receta previa o error al cargar", e); 
    }

    //  Dibujar la tabla
    renderizarTablaReceta();

    //  Mostrar modal
    new bootstrap.Modal(document.getElementById('modalReceta')).show();
}

// Cargar lista de ingredientes disponibles (Inventario)
async function cargarSelectIngredientes() {
    const select = document.getElementById("selectIngrediente");
    select.innerHTML = '<option value="">Seleccione...</option>';
    
    try {
        const res = await fetch("/api/ingredientes/listar"); 
        const data = await res.json();
        
        if(data.ingredientes) {
            data.ingredientes.forEach(ing => {
                // Usamos '||' para leer cualquiera de los dos nombres que envíe el backend
                const idReal = ing.id_ingrediente || ing.id_ingredientes; 
                
                select.innerHTML += `<option value="${idReal}" data-unidad="${ing.unidad}">
                    ${ing.nombre} (${ing.unidad})
                </option>`;
            });
        }
    } catch (err) {
        console.error("Error cargando ingredientes", err);
    }
}

//  Agregar ingrediente del select a la tabla temporal
function agregarIngredienteALista() {
    const select = document.getElementById("selectIngrediente");
    const cantidadInput = document.getElementById("inputCantidadIngrediente");
    const cantidad = cantidadInput.value;
    
    // Validaciones
    if (!select.value || select.value === "undefined") {
        Swal.fire("Error", "Error con el ID del ingrediente. Recarga la página.", "error");
        return;
    }
    if (!cantidad || cantidad <= 0) {
        Swal.fire("Atención", "Ingresa una cantidad válida", "warning");
        return;
    }

    const idIngrediente = select.value;
    const nombreIngrediente = select.options[select.selectedIndex].text; // Texto visible (Ej: Harina (kg))
    
    // BUSCAR SI YA EXISTE
    // Convertimos ambos a String para evitar errores de tipo (numero vs texto)
    const existe = listaIngredientesTemp.find(i => String(i.id) === String(idIngrediente));
    
    if (existe) {
        // Si existe, sumamos
        existe.cantidad = parseFloat(existe.cantidad) + parseFloat(cantidad);
    } else {
        // Si no existe, agregamos nuevo
        listaIngredientesTemp.push({
            id: idIngrediente,
            nombre: nombreIngrediente,
            cantidad: parseFloat(cantidad)
        });
    }

    // Limpiar inputs y redibujar
    select.value = "";
    cantidadInput.value = "";
    renderizarTablaReceta();
}

// Renderizar tabla visual
function renderizarTablaReceta() {
    const tbody = document.getElementById("tbodyReceta");
    const msg = document.getElementById("mensajeSinIngredientes");
    
    tbody.innerHTML = "";

    if (listaIngredientesTemp.length === 0) {
        msg.style.display = "block";
    } else {
        msg.style.display = "none";
        listaIngredientesTemp.forEach((item, index) => {
            tbody.innerHTML += `
                <tr>
                    <td>${item.nombre}</td>
                    <td class="fw-bold text-center">${item.cantidad}</td>
                    <td class="text-center">
                        <button class="btn btn-outline-danger btn-sm py-0" onclick="eliminarIngredienteReceta(${index})">
                            <i class="bi bi-x"></i>
                        </button>
                    </td>
                </tr>
            `;
        });
    }
}

function eliminarIngredienteReceta(index) {
    listaIngredientesTemp.splice(index, 1);
    renderizarTablaReceta();
}


async function guardarReceta() {
    if (listaIngredientesTemp.length === 0) {
        Swal.fire("Receta Vacía", "Agrega al menos un ingrediente antes de guardar.", "warning");
        return;
    }

    try {
        const res = await fetch("/api/comidas/receta/guardar", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
                id_comida: idComidaReceta, 
                ingredientes: listaIngredientesTemp 
            })
        });
        
        const data = await res.json();
        
        if(data.success) {
            Swal.fire({
                icon: "success",
                title: "¡Receta Guardada!",
                text: "Ahora el sistema descontará estos ingredientes al vender.",
                timer: 2000,
                showConfirmButton: false
            });
            
            // Cerrar modal
            const modalEl = document.getElementById('modalReceta');
            const modalInstance = bootstrap.Modal.getInstance(modalEl);
            modalInstance.hide();
        } else {
            Swal.fire("Error", data.message || "No se pudo guardar", "error");
        }

    } catch(e) {
        console.error(e);
        Swal.fire("Error", "Ocurrió un error de conexión", "error");
    }
}

// Exponer globalmente
window.gestionarReceta = gestionarReceta;
window.agregarIngredienteALista = agregarIngredienteALista;
window.eliminarIngredienteReceta = eliminarIngredienteReceta;
window.guardarReceta = guardarReceta;