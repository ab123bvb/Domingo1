// ==========================================
//      LÓGICA PUNTO DE VENTA 
// ==========================================

let todosLosProductos = [];
let carritoCaja = [];
const usuario = JSON.parse(sessionStorage.getItem("usuarioSesion"));

document.addEventListener("DOMContentLoaded", async () => {
    // Seguridad Admin
    if (!usuario || usuario.rol !== 'admin') {
        window.location.href = "login.html";
        return;
    }
    
    await cargarCatalogoCaja();
});

// --- CARGAR CATÁLOGO  ---
async function cargarCatalogoCaja() {
    try {
        const res = await fetch('/api/catalogo/listar');
        const data = await res.json();
        
        if(data.success) {
            todosLosProductos = data.catalogo;
            
            // Generar Filtros
            const categoriasUnicas = [...new Set(todosLosProductos.map(p => p.categoria))];
            const divCat = document.getElementById("contenedorCategorias");
            
            divCat.innerHTML = `<button class="btn btn-dark btn-sm active" onclick="filtrarCaja('todas', this)">Todas</button>`;
            
            categoriasUnicas.forEach(cat => {
                divCat.innerHTML += `<button class="btn btn-outline-dark btn-sm" onclick="filtrarCaja('${cat}', this)">${cat}</button>`;
            });

            renderProductos(todosLosProductos);
        }
    } catch(e) { 
        console.error(e); 
        document.getElementById("gridProductos").innerHTML = '<p class="text-danger text-center">Error de conexión</p>';
    }
}

// --- RENDERIZAR (Compacto para Caja) ---
function renderProductos(lista) {
    const grid = document.getElementById("gridProductos");
    grid.innerHTML = "";
    
    if(lista.length === 0) {
        grid.innerHTML = `<div class="col-12 text-center text-muted py-4">No hay productos.</div>`;
        return;
    }

    lista.forEach(p => {
        // Precio con IVA visual
        const precioConIva = Math.round(p.precio * 1.19);
        const precioFmt = new Intl.NumberFormat('es-CL', {style: 'currency', currency: 'CLP'}).format(precioConIva);
        
        // Botón grande para toque rápido
        grid.innerHTML += `
            <div class="col-6 col-md-4 col-lg-3">
                <button class="btn btn-light border w-100 h-100 btn-producto p-2 shadow-sm text-start position-relative" 
                    onclick="agregarCaja('${p.tipo}', ${p.id})">
                    
                    <span class="badge bg-secondary position-absolute top-0 end-0 m-1" style="font-size:0.6rem;">${p.categoria}</span>
                    
                    <div class="fw-bold text-dark text-truncate mt-2" title="${p.nombre}">${p.nombre}</div>
                    <div class="text-primary fw-bold mt-1">${precioFmt}</div>
                </button>
            </div>
        `;
    });
}

window.filtrarCaja = (cat, btn) => {
    const btns = document.querySelectorAll('#contenedorCategorias button');
    btns.forEach(b => { b.classList.remove('btn-dark', 'active'); b.classList.add('btn-outline-dark'); });
    btn.classList.remove('btn-outline-dark'); btn.classList.add('btn-dark', 'active');

    if(cat === 'todas') renderProductos(todosLosProductos);
    else renderProductos(todosLosProductos.filter(p => p.categoria === cat));
};

// Buscador rápido
document.getElementById("busquedaProd").addEventListener("keyup", (e) => {
    const txt = e.target.value.toLowerCase();
    renderProductos(todosLosProductos.filter(p => p.nombre.toLowerCase().includes(txt)));
});

// --- CARRITO (Con lógica de tipos) ---
window.agregarCaja = (tipo, id) => {
    const prod = todosLosProductos.find(p => p.id === id && p.tipo === tipo);
    const existe = carritoCaja.find(item => item.id === id && item.tipo === tipo);
    
    if(existe) {
        existe.cantidad++;
    } else {
        carritoCaja.push({ 
            id: prod.id,
            tipo: prod.tipo,
            nombre: prod.nombre,
            precio: prod.precio, // Precio Base
            cantidad: 1 
        });
    }
    
    renderCarrito();
};

function renderCarrito() {
    const tbody = document.getElementById("tablaCarritoCaja");
    tbody.innerHTML = "";
    let total = 0;

    carritoCaja.forEach((p, index) => {
        const precioIva = Math.round(p.precio * 1.19);
        const subtotal = precioIva * p.cantidad;
        total += subtotal;

        tbody.innerHTML += `
            <tr>
                <td>
                    <div class="lh-1">
                        <small class="text-muted" style="font-size:0.65rem;">${p.tipo.toUpperCase()}</small><br>
                        ${p.nombre}
                    </div>
                </td>
                <td class="text-center" width="70">
                    <input type="number" class="form-control form-control-sm text-center p-0" 
                        value="${p.cantidad}" min="1" 
                        onchange="cambiarCantidad(${index}, this.value)">
                </td>
                <td class="text-end fw-bold" style="font-size:0.9rem;">$${subtotal.toLocaleString("es-CL")}</td>
                <td width="30">
                    <button class="btn btn-link text-danger p-0" onclick="eliminarItem(${index})">
                        <i class="bi bi-x-circle"></i>
                    </button>
                </td>
            </tr>
        `;
    });

    // Guardamos el total en un data-attribute para leerlo fácil al cobrar
    const totalElem = document.getElementById("totalCaja");
    totalElem.textContent = "$" + total.toLocaleString("es-CL");
    totalElem.dataset.valor = total; 
    
    calcularVuelto();
}

window.cambiarCantidad = (index, val) => {
    if(val < 1) val = 1;
    carritoCaja[index].cantidad = parseInt(val);
    renderCarrito();
};

window.eliminarItem = (index) => {
    carritoCaja.splice(index, 1);
    renderCarrito();
};

// --- 4. PAGO Y VUELTO ---
window.toggleMontoEfectivo = () => {
    const metodo = document.getElementById("metodoPagoCaja").value;
    const div = document.getElementById("divEfectivo");
    div.style.display = metodo === 'Efectivo' ? 'block' : 'none';
};

window.calcularVuelto = () => {
    const total = parseInt(document.getElementById("totalCaja").dataset.valor || 0);
    const recibido = parseInt(document.getElementById("montoRecibido").value || 0);
    const lbl = document.getElementById("txtVuelto");
    
    if(recibido >= total) {
        lbl.textContent = "Vuelto: $" + (recibido - total).toLocaleString("es-CL");
        lbl.className = "text-end mt-1 text-success fw-bold";
    } else {
        lbl.textContent = "Faltan: $" + (total - recibido).toLocaleString("es-CL");
        lbl.className = "text-end mt-1 text-danger fw-bold";
    }
};

// ---FINALIZAR VENTA (Envío al Backend) ---
window.finalizarVentaCaja = async () => {
    // Validaciones
    if(carritoCaja.length === 0) return Swal.fire("Carrito Vacío", "", "warning");

    const total = parseInt(document.getElementById("totalCaja").dataset.valor || 0);
    const metodo = document.getElementById("metodoPagoCaja").value;
    const recibido = parseInt(document.getElementById("montoRecibido").value || 0);
    const nombreCliente = document.getElementById("clienteCaja").value.trim();

    if (!nombreCliente) {
        return Swal.fire({icon: 'warning', title: 'Falta Cliente', text: 'Ingresa un nombre.', target: document.getElementById('clienteCaja')});
    }

    if(metodo === 'Efectivo' && recibido < total) {
        return Swal.fire("Error", "Monto insuficiente.", "error");
    }

    // Datos para el Controlador
    const datos = {
        id_local: usuario.id_local || 1,
        items: carritoCaja.map(c => ({ 
            id: c.id,     // ID genérico
            tipo: c.tipo, // Tipo para que el modelo sepa dónde guardar
            cantidad: c.cantidad, 
            precio: c.precio // Precio base
        })),
        nombre_cliente: nombreCliente,
        tipo_pedido: document.querySelector('input[name="tipoCaja"]:checked').value,
        metodo_pago: metodo,
        total_pagado: total
    };

    try {
        Swal.fire({title:'Procesando...', didOpen:()=>Swal.showLoading()});
        
        const res = await fetch('/api/pedidos/caja', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(datos)
        });
        const data = await res.json();

        if(data.success) {
            Swal.fire({
                icon: 'success',
                title: '¡Venta Exitosa!',
                html: `
                    <h4 class="text-success">Pedido enviado a cocina </h4>
                    <p class="mb-1 fs-5">Ticket <strong>#${data.id_pedido}</strong></p>
                    ${metodo === 'Efectivo' ? `<hr><strong>Entregar Vuelto: $${(recibido - total).toLocaleString('es-CL')}</strong>` : ''}
                `,
                timer: 4000,
                showConfirmButton: true,
                confirmButtonText: 'Aceptar'
            });

            // Limpieza total para el siguiente cliente
            carritoCaja = [];
            document.getElementById("clienteCaja").value = "";
            document.getElementById("montoRecibido").value = "";
            document.getElementById("txtVuelto").textContent = "Vuelto: $0";
            renderCarrito();
        } else {
            Swal.fire("Error", data.message, "error");
        }
    } catch(e) { 
        console.error(e);
        Swal.fire("Error", "Error de conexión", "error");
    }
};