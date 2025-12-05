// --- CONFIGURACIÓN DE BASES ---
// Estas son las opciones fijas que ofreces como base
const BASES = [
    { id: 1001, nombre: "Pizza a tu Gusto", precio: 5000, icono: "bi-circle", desc: "Masa + Salsa Tomate + Queso Base" },
    { id: 1002, nombre: "Sándwich Maestro", precio: 4000, icono: "bi-layers", desc: "Pan Frica + Mayonesa Base" },
    { id: 1003, nombre: "Papas Supremas", precio: 3000, icono: "bi-basket", desc: "Porción Grande de Papas Fritas" }
];

// --- VARIABLES GLOBALES ---
let baseSeleccionada = null;
let ingredientesDisponibles = []; // Aquí guardaremos lo que viene de la BD
let agregados = []; // Aquí guardaremos lo que el usuario va sumando

// --- INICIALIZACIÓN ---
document.addEventListener("DOMContentLoaded", async () => {
    renderBases();
    await cargarIngredientesExtras();
    
    // Event Listener para el botón Agregar
    document.getElementById("btnAgregarIngrediente").addEventListener("click", agregarIngredienteALista);
});

// 1. RENDERIZAR LAS BASES (Pizza, Sandwich, etc)
function renderBases() {
    const contenedor = document.getElementById("contenedorBases");
    contenedor.innerHTML = "";
    
    BASES.forEach(base => {
        contenedor.innerHTML += `
            <div class="col-md-4">
                <div class="card h-100 btn-base border" 
                     style="cursor:pointer; transition: transform 0.2s;" 
                     onclick="seleccionarBase(${base.id}, this)">
                    <div class="card-body text-center">
                        <i class="bi ${base.icono} display-4 text-warning mb-2"></i>
                        <h6 class="fw-bold">${base.nombre}</h6>
                        <p class="small text-muted mb-2" style="font-size: 0.8rem;">${base.desc}</p>
                        <span class="badge bg-primary fs-6">${formatearDinero(base.precio)}</span>
                    </div>
                </div>
            </div>
        `;
    });
}

// CARGAR INGREDIENTES DESDE EL BACKEND
async function cargarIngredientesExtras() {
    try {
        // Petición a la ruta específica de extras
        const res = await fetch("http://158.23.162.69:8888/api/ingredientes/extras");
        
        if (!res.ok) throw new Error("Error conectando con el servidor");

        const data = await res.json();
        const select = document.getElementById('selectIngredientes');
        select.innerHTML = '<option value="">Seleccione ingrediente...</option>';
        
        // Limpiamos el array global
        ingredientesDisponibles = [];

        if (data.success) {
            data.ingredientes.forEach(ing => {
                
                ingredientesDisponibles.push({
                    id: ing.id_ingredientes,
                    nombre: ing.nombre,
                    precio: parseInt(ing.precio_extra)
                });

                // Creamos la opción en el HTML
                const precioFmt = formatearDinero(ing.precio_extra);
                const option = document.createElement('option');
                option.value = ing.id_ingredientes;
                option.textContent = `${ing.nombre} (+${precioFmt})`;
                select.appendChild(option);
            });
        }
    } catch (error) {
        console.error("Error:", error);
        document.getElementById('selectIngredientes').innerHTML = '<option>Error al cargar</option>';
    }
}

// SELECCIONAR UNA BASE
window.seleccionarBase = (idBase, elementoHTML) => {
    // Buscar la base en el array constante
    baseSeleccionada = BASES.find(b => b.id === idBase);
    
    // Resetear lista de agregados al cambiar de base
    agregados = []; 
    
    // Mostrar sección de ingredientes
    document.getElementById("cardIngredientes").style.display = "block";
    
    // Efectos visuales (Resaltar selección)
    document.querySelectorAll(".btn-base").forEach(el => {
        el.classList.remove("border-success", "bg-light", "shadow");
        el.classList.add("border");
    });
    elementoHTML.classList.remove("border");
    elementoHTML.classList.add("border-success", "bg-light", "shadow");

    actualizarResumenVisual();
};

// AGREGAR INGREDIENTE A LA LISTA (LÓGICA + VISUAL)
function agregarIngredienteALista() {
    const select = document.getElementById("selectIngredientes");
    const idIngrediente = parseInt(select.value);

    // Validación
    if (!idIngrediente) {
        return Swal.fire("Atención", "Selecciona un ingrediente de la lista.", "warning");
    }

    // Buscar datos completos en el array que cargamos al principio
    const ingredienteData = ingredientesDisponibles.find(i => i.id === idIngrediente);

    if (ingredienteData) {
        // Agregar al array de agregados
        agregados.push(ingredienteData);
        
        // Actualizar vista
        actualizarResumenVisual();
        
        // Resetear select para facilitar agregar otro
        select.value = "";
    }
}

// QUITAR INGREDIENTE
window.quitarIngrediente = (index) => {
    // Eliminar del array por índice
    agregados.splice(index, 1);
    actualizarResumenVisual();
};

// ACTUALIZAR EL RESUMEN (DERECHA)
function actualizarResumenVisual() {
    if (!baseSeleccionada) return;

    // Datos Base
    document.getElementById("txtNombreBase").textContent = baseSeleccionada.nombre;
    document.getElementById("txtPrecioBase").textContent = formatearDinero(baseSeleccionada.precio);

    // Lista Agregados
    const listaHTML = document.getElementById("listaAgregados");
    listaHTML.innerHTML = "";

    let sumaExtras = 0;

    if (agregados.length === 0) {
        listaHTML.innerHTML = '<li class="list-group-item text-center text-muted small fst-italic">Sin extras agregados.</li>';
    } else {
        agregados.forEach((ing, index) => {
            sumaExtras += ing.precio;
            listaHTML.innerHTML += `
                <li class="list-group-item d-flex justify-content-between align-items-center animate__animated animate__fadeIn">
                    <span>${ing.nombre}</span>
                    <div>
                        <span class="badge bg-light text-dark border me-2">+${formatearDinero(ing.precio)}</span>
                        <button class="btn btn-sm btn-outline-danger border-0" onclick="quitarIngrediente(${index})">
                            <i class="bi bi-trash"></i>
                        </button>
                    </div>
                </li>
            `;
        });
    }

    // Calcular Total Final
    const totalFinal = baseSeleccionada.precio + sumaExtras;
    const txtTotal = document.getElementById("txtTotal");
    txtTotal.textContent = formatearDinero(totalFinal);
    txtTotal.dataset.valor = totalFinal; // Guardamos el valor numérico 
}

// FINALIZAR Y MANDAR AL CARRITO
window.finalizarPersonalizacion = () => {
    if (!baseSeleccionada) {
        return Swal.fire("Falta información", "Primero debes seleccionar una base (Pizza, Sándwich, etc).", "warning");
    }

    const precioTotal = parseInt(document.getElementById("txtTotal").dataset.valor);

    // Creamos el objeto del producto personalizado
    const productoCustom = {
        id_origen: Date.now(), // ID único basado en fecha
        tipo: 'custom',        // Marcamos que es personalizado
        nombre: `${baseSeleccionada.nombre} (Personalizada)`,
        precio_venta: precioTotal,
        cantidad: 1,
        detalle: {
            base: baseSeleccionada.nombre,
            extras: agregados.map(a => a.nombre).join(", ")
        },
        // Guardamos los ingredientes para descontar stock después
        ingredientes_ids: agregados.map(a => a.id) 
    };

    // Guardar en SessionStorage (Carrito)
    let carrito = JSON.parse(sessionStorage.getItem("carritoCliente")) || [];
    carrito.push(productoCustom);
    sessionStorage.setItem("carritoCliente", JSON.stringify(carrito));

    // Confirmación y Redirección
    Swal.fire({
        icon: 'success',
        title: '¡Listo!',
        text: 'Tu creación se agregó al carrito.',
        showConfirmButton: false,
        timer: 1500
    }).then(() => {
        window.location.href = "index.html"; 
    });
};

//Formatear Pesos Chilenos
function formatearDinero(valor) {
    return new Intl.NumberFormat('es-CL', {
        style: 'currency', 
        currency: 'CLP',
        minimumFractionDigits: 0 
    }).format(valor);
}