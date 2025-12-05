// ==========================================
//      LÓGICA DEL MENÚ PRINCIPAL (FINAL)
// ==========================================

let todosLosProductos = [];
let carrito = [];
let pedidoPendienteDePago = null;
let misPedidosIds = [];

document.addEventListener("DOMContentLoaded", async () => {
    const usuario = JSON.parse(sessionStorage.getItem("usuarioSesion"));
    
    if(usuario) {
        const saludo = document.getElementById("saludoUsuario");
        if(saludo) saludo.textContent = `Hola, ${usuario.nombre} ${usuario.apellido || ''}`;
        
        if (usuario.rol === 'usuario') {
            const btnLogout = document.getElementById("btnLogout");
            if(btnLogout && !document.getElementById("btnMisPedidos")) {
                const btnHistorial = document.createElement("a");
                btnHistorial.id = "btnMisPedidos"; 
                btnHistorial.href = "mis_pedidos.html";
                btnHistorial.className = "btn btn-outline-light me-2 btn-sm";
                btnHistorial.innerHTML = '<i class="bi bi-clock-history"></i> Mis Pedidos';
                btnLogout.parentNode.insertBefore(btnHistorial, btnLogout);
            }
        }
        if (usuario.id_usuario) {
            await cargarIdsMisPedidos(usuario.id_usuario);
            conectarSocketNotificaciones();
        }
    } else {
        const saludo = document.getElementById("saludoUsuario");
        if(saludo) saludo.textContent = "Inicia sesión para ordenar más rápido.";
        conectarSocketNotificaciones();
    }

    const carritoGuardado = sessionStorage.getItem("carritoCliente");
    if (carritoGuardado) {
        carrito = JSON.parse(carritoGuardado);
        actualizarVistaCarrito(); 
    }

    verificarPedidoActivoStorage();
    await cargarProductos(); 
});

function guardarCarritoStorage() {
    sessionStorage.setItem("carritoCliente", JSON.stringify(carrito));
}

// --- CATÁLOGO ---
async function cargarProductos() {
    try {
        const res = await fetch('/api/catalogo/listar');
        const data = await res.json();
        if(data.success) {
            todosLosProductos = data.catalogo;
            const categoriasUnicas = [...new Set(todosLosProductos.map(p => p.categoria))];
            const divCat = document.getElementById("contenedorCategorias");
            if(divCat) {
                divCat.innerHTML = `<button class="cat-btn active" onclick="filtrarPor('todas', this)">Todas</button>`;
                categoriasUnicas.forEach(cat => {
                    divCat.innerHTML += `<button class="cat-btn" onclick="filtrarPor('${cat}', this)">${cat}</button>`;
                });
            }
            renderizarProductos(todosLosProductos);
        }
    } catch (error) { console.error(error); }
}

function renderizarProductos(lista) {
    const contenedor = document.getElementById("contenedorProductos");
    if(!contenedor) return;
    contenedor.innerHTML = "";
    if(lista.length === 0) {
        contenedor.innerHTML = `<div class="col-12 text-center text-muted">No hay productos.</div>`;
        return;
    }
    lista.forEach(p => {
        const img = p.ruta_imagen || "https://via.placeholder.com/300x200";
        const precioConIva = Math.round(p.precio * 1.19); 
        const precioFmt = new Intl.NumberFormat('es-CL', {style: 'currency', currency: 'CLP'}).format(precioConIva);

        contenedor.innerHTML += `
            <div class="col-md-6 col-lg-3 fade-in">
                <div class="card card-product h-100 border-0 shadow-sm">
                    <img src="${img}" class="img-producto" alt="${p.nombre}">
                    <div class="card-body d-flex flex-column">
                        <div class="d-flex justify-content-between align-items-start mb-2">
                            <h5 class="card-title fw-bold mb-0 text-truncate" title="${p.nombre}">${p.nombre}</h5>
                            <span class="badge bg-primary">${precioFmt}</span>
                        </div>
                        <p class="card-text text-muted small flex-grow-1">${p.descripcion || ''}</p>
                        <button class="btn btn-outline-primary w-100 mt-3" onclick="agregarAlCarrito('${p.tipo}', ${p.id})">
                            <i class="bi bi-plus-lg"></i> Agregar
                        </button>
                    </div>
                </div>
            </div>`;
    });
}

window.filtrarPor = function(categoria, btn) {
    document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    if(categoria === 'todas') renderizarProductos(todosLosProductos);
    else renderizarProductos(todosLosProductos.filter(p => p.categoria === categoria));
};

window.agregarAlCarrito = function(tipo, id) {
    const producto = todosLosProductos.find(p => p.id === id && p.tipo === tipo);
    const existe = carrito.find(item => item.id_origen === id && item.tipo === tipo);
    
    if(existe) {
        existe.cantidad++;
    } else {
        carrito.push({ 
            id_origen: producto.id,
            tipo: producto.tipo,
            nombre: producto.nombre,
            precio_venta: producto.precio, 
            cantidad: 1
        });
    }
    guardarCarritoStorage(); 
    actualizarVistaCarrito();
    const toast = Swal.mixin({toast: true, position: 'top-end', showConfirmButton: false, timer: 1500});
    toast.fire({ icon: 'success', title: 'Agregado' });
};

function actualizarVistaCarrito() {
    const listaHTML = document.getElementById("listaCarrito");
    const contador = document.getElementById("contadorCarrito");
    const totalHTML = document.getElementById("totalCarrito");

    contador.textContent = carrito.reduce((acc, item) => acc + item.cantidad, 0);

    if(carrito.length === 0) {
        listaHTML.innerHTML = `<div class="text-center text-muted mt-5"><i class="bi bi-basket display-1"></i><p class="mt-3">Tu carrito está vacío</p></div>`;
        totalHTML.textContent = "$0";
        return;
    }

    listaHTML.innerHTML = '<ul class="list-group list-group-flush">';
    let totalPrecio = 0;
    carrito.forEach((item, index) => {
        const precioUnitarioConIva = Math.round(item.precio_venta * 1.19);
        const subtotal = precioUnitarioConIva * item.cantidad;
        totalPrecio += subtotal;
        listaHTML.innerHTML += `
            <li class="list-group-item d-flex justify-content-between align-items-center px-0">
                <div><h6 class="my-0">${item.nombre}</h6><small class="text-muted">$${precioUnitarioConIva} x ${item.cantidad}</small></div>
                <div class="d-flex align-items-center">
                    <span class="text-muted me-3">$${subtotal}</span>
                    <button class="btn btn-sm btn-outline-danger border-0" onclick="eliminarDelCarrito(${index})"><i class="bi bi-trash"></i></button>
                </div>
            </li>`;
    });
    listaHTML.innerHTML += '</ul>';
    totalHTML.textContent = new Intl.NumberFormat('es-CL', {style: 'currency', currency: 'CLP'}).format(totalPrecio);
}

window.eliminarDelCarrito = function(index) {
    carrito.splice(index, 1);
    guardarCarritoStorage();
    actualizarVistaCarrito();
};

// --- CHECKOUT ---
window.toggleCamposEntrega = function() {
    const esDomicilio = document.getElementById("optionDomicilio").checked;
    const divDireccion = document.getElementById("camposDomicilio");
    const inputDireccion = document.getElementById("chkDireccion");
    const lblTotal = document.getElementById("chkTotalPago");
    const pMensaje = document.getElementById("msgDelivery");
    
    let total = carrito.reduce((sum, item) => sum + (Math.round(item.precio_venta * 1.19) * item.cantidad), 0);
    if (esDomicilio) {
        divDireccion.style.display = "block";
        inputDireccion.setAttribute("required", "true");
        total += 1500; 
        pMensaje.style.display = "block";
    } else {
        divDireccion.style.display = "none";
        inputDireccion.removeAttribute("required");
        inputDireccion.value = ""; 
        pMensaje.style.display = "none";
    }
    lblTotal.textContent = new Intl.NumberFormat('es-CL', {style: 'currency', currency: 'CLP'}).format(total);
};

window.procesarCompra = function() {
    if(carrito.length === 0) { Swal.fire("Carrito vacío", "", "warning"); return; }
    window.toggleCamposEntrega(); // Recalcular totales visuales
    
    const usuario = JSON.parse(sessionStorage.getItem("usuarioSesion"));
    const inputNombre = document.getElementById("chkNombre");
    const inputTelefono = document.getElementById("chkTelefono");
    const inputDireccion = document.getElementById("chkDireccion");

    if (usuario) {
        inputNombre.value = `${usuario.nombre} ${usuario.apellido || ''}`.trim();
        inputTelefono.value = usuario.telefono || ''; 
        inputDireccion.value = usuario.direccion || '';
        inputNombre.readOnly = true; inputNombre.classList.add('bg-light');
    } else {
        document.getElementById("formCheckout").reset();
        inputNombre.readOnly = false; inputNombre.classList.remove('bg-light');
    }
    toggleProgramacion(); 
    new bootstrap.Modal(document.getElementById('modalCheckout')).show();
};

window.toggleProgramacion = function() {
    const esProgramado = document.getElementById("optProgramar").checked;
    const div = document.getElementById("divProgramacion");
    const selectPago = document.getElementById("chkMetodoPago");
    const inputFecha = document.getElementById("chkFecha");
    const inputHora = document.getElementById("chkHora");

    if (esProgramado) {
        div.style.display = "block";
        const hoy = new Date();
        const max = new Date();
        max.setDate(hoy.getDate() + 2);
        
        const formatear = (d) => {
            const year = d.getFullYear();
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
        };
        
        inputFecha.min = formatear(hoy);
        inputFecha.max = formatear(max);
        inputFecha.value = formatear(hoy);
        
        // Hora por defecto inteligente
        inputHora.min = "12:00";
        inputHora.max = "22:30";
        
        selectPago.value = "Webpay";
        selectPago.disabled = true; 
    } else {
        div.style.display = "none";
        selectPago.disabled = false;
        selectPago.value = "Efectivo";
        inputFecha.value = "";
    }
};

window.confirmarPedido = async function() {
    const tipoEntrega = document.querySelector('input[name="tipoEntrega"]:checked').value;
    const tipoTiempo = document.querySelector('input[name="tipoTiempo"]:checked').value;
    const nombre = document.getElementById("chkNombre").value.trim();
    const telefono = document.getElementById("chkTelefono").value.trim().replace(/\s/g, '');    
    const direccion = document.getElementById("chkDireccion").value.trim();
    const metodoPago = document.getElementById("chkMetodoPago").value;

    // --- VALIDACIÓN TELÉFONO  ---
    // 1. Si empieza con +56 o 56
    if (telefono.startsWith("+56") || telefono.startsWith("56")) {
        return Swal.fire("Formato Incorrecto", "Por favor ingresa el número sin el código +56.", "warning");
    }

    // Validar que sean exactamente 9 números y empiece con 9 (Formato Chile)
    // Regex: ^9 significa que empieza con 9. \d{8} significa 8 dígitos más. Total 9.
    const regexCelular = /^9\d{8}$/;
    
    if (!regexCelular.test(telefono)) {
        return Swal.fire("Teléfono Inválido", "El celular debe tener 9 dígitos y comenzar con 9 (Ej: 912345678).", "warning");
    }

    let fechaProgramada = null;
    if (tipoTiempo === 'programar') {
        const fecha = document.getElementById("chkFecha").value;
        const hora = document.getElementById("chkHora").value;
        if (!fecha || !hora) return Swal.fire("Atención", "Selecciona fecha y hora", "warning");
        
        // Validación Horario
        if (hora < "12:00" || hora > "22:30") return Swal.fire("Horario Inválido", "Solo 12:00 a 22:30 hrs", "error");
        
        fechaProgramada = `${fecha} ${hora}:00`;
    }

    if (!nombre || !telefono || (tipoEntrega === 'Domicilio' && !direccion)) {
        return Swal.fire("Faltan datos", "Completa los campos.", "warning");
    }

    let totalFinal = carrito.reduce((sum, item) => sum + (Math.round(item.precio_venta * 1.19) * item.cantidad), 0);
    if (tipoEntrega === 'Domicilio') totalFinal += 1500;

    const usuario = JSON.parse(sessionStorage.getItem("usuarioSesion"));
    
    const pedidoData = {
        id_usuario: usuario ? usuario.id_usuario : null,
        id_local: 1,
        nombre_cliente: nombre,
        telefono_contacto: telefono, 
        direccion_entrega: tipoEntrega === 'Domicilio' ? direccion : 'Retiro en Local',
        tipo_pedido: tipoEntrega,
        metodo_pago: metodoPago,
        fecha_programada: fechaProgramada,
        totalCalculado: totalFinal,
        items: carrito.map(c => ({ 
            id: c.id_origen,
            tipo: c.tipo,
            cantidad: c.cantidad, 
            precio: c.precio_venta 
        }))
    };

    if (metodoPago === 'Webpay') {
        pedidoPendienteDePago = pedidoData;
        document.getElementById("wpMontoDisplay").textContent = new Intl.NumberFormat('es-CL', {style: 'currency', currency: 'CLP'}).format(totalFinal);
        bootstrap.Modal.getInstance(document.getElementById('modalCheckout')).hide();
        new bootstrap.Modal(document.getElementById('modalWebpay')).show();
    } else {
        enviarPedidoAlBackend(pedidoData);
    }
};

window.procesarPagoFicticio = function() {
    const card = document.getElementById("cardNum").value;
    if(card.length < 13) { Swal.fire("Error", "Tarjeta inválida", "error"); return; }
    document.getElementById("wpLoading").style.display = "block";
    const botones = document.querySelectorAll("#modalWebpay button");
    botones.forEach(b => b.disabled = true);
    
    setTimeout(() => {
        bootstrap.Modal.getInstance(document.getElementById('modalWebpay')).hide();
        document.getElementById("wpLoading").style.display = "none";
        botones.forEach(b => b.disabled = false);
        document.getElementById("formTarjeta").reset();
        if(pedidoPendienteDePago) enviarPedidoAlBackend(pedidoPendienteDePago);
    }, 3000);
};

window.cancelarPagoWebpay = function() {
    bootstrap.Modal.getInstance(document.getElementById('modalWebpay')).hide();
    new bootstrap.Modal(document.getElementById('modalCheckout')).show();
    pedidoPendienteDePago = null;
};

async function enviarPedidoAlBackend(datos) {
    try {
        Swal.fire({ title: 'Generando orden...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
        
        const { totalCalculado, ...datosParaAPI } = datos;
     
        datosParaAPI.items = carrito.map(item => ({
            id_origen: item.id_origen || item.id, // Aseguramos el ID
            tipo: item.tipo,
            cantidad: item.cantidad,
            precio: item.precio_venta || item.precio,
                        nombre: item.nombre,
            detalle: item.detalle, 
            ingredientes_ids: item.ingredientes_ids || [] 
        }));
        // ----------------------------------------

        const res = await fetch('/api/pedidos/crear', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(datosParaAPI)
        });
        const data = await res.json();

        if (data.success) {
            let mensaje = `Tu número de pedido es #${data.id_pedido}.`;
            if(datos.metodo_pago === 'Webpay') mensaje += " Pago exitoso.";
            
            // GUARDAR COPIA DEL CARRITO (Con nombres y precios reales)
            const itemsCopia = JSON.parse(JSON.stringify(carrito)); 

            Swal.fire({
                icon: 'success', title: '¡Pedido Confirmado!', text: mensaje,
                showCancelButton: true, confirmButtonText: 'Aceptar', cancelButtonText: 'Descargar Boleta',
                confirmButtonColor: '#198754', cancelButtonColor: '#0d6efd'
            }).then((result) => {
                
                // Limpieza
                carrito = [];
                sessionStorage.removeItem("carritoCliente");
                actualizarVistaCarrito();
                
                // Intentar cerrar modal si existe
                const modalChkEl = document.getElementById('modalCheckout');
                if(modalChkEl) {
                    const modalChk = bootstrap.Modal.getInstance(modalChkEl);
                    if(modalChk) modalChk.hide();
                }
                
                if (typeof iniciarCuentaRegresiva === 'function') iniciarCuentaRegresiva(data.id_pedido); 
                if(datos.id_usuario && typeof cargarIdsMisPedidos === 'function') cargarIdsMisPedidos(datos.id_usuario);

                // GENERAR BOLETA CON DETALLE REAL
                if (result.dismiss === Swal.DismissReason.cancel) {
                    let costoEnvio = datos.tipo_pedido === 'Domicilio' ? 1500 : 0;
                    
                    const itemsBoleta = itemsCopia.map(c => ({
                        cantidad: c.cantidad,
                        nombre: c.nombre,
                        precio: c.precio_venta 
                    }));

                    const boletaData = {
                        id_pedido: data.id_pedido,
                        fecha: new Date(),
                        nombre_cliente: datos.nombre_cliente,
                        total: datos.totalCalculado,
                        costo_envio: costoEnvio,
                        items: itemsBoleta
                    };
                    
                    if (window.generarBoletaPDF) generarBoletaPDF(boletaData);
                }
            });
        } else {
            Swal.fire("Error", data.message || "Error al crear el pedido", "error");
        }
    } catch (error) { 
        console.error(error); 
        Swal.fire("Error", "Error de conexión con el servidor", "error"); 
    }
}

// ==========================================
//   WIDGET DE ESTADO (CONFIRMACIÓN MANUAL)
// ==========================================

window.iniciarCuentaRegresiva = function(idPedido, fechaProgramada = null) {
    const widget = document.getElementById("widgetPedido");
    if(!widget) return;

    document.getElementById("bloqueConfirmacion").style.display = "block";
    document.getElementById("bloqueSeguimiento").style.display = "none";
    document.getElementById("wpId").textContent = idPedido;
    widget.style.display = "block";

    widget.dataset.idPedido = idPedido;
    sessionStorage.setItem("pedido_activo_id", idPedido);
    
    // GUARDAMOS LA FECHA PARA RECORDARLA AL RECARGAR
    if(fechaProgramada) {
        sessionStorage.setItem("pedido_fecha_prog", fechaProgramada);
    } else {
        sessionStorage.removeItem("pedido_fecha_prog");
    }
};

window.confirmarPedidoUsuario = async function() {
    const id = sessionStorage.getItem("pedido_activo_id");
    if(!id) return;

    document.getElementById("bloqueConfirmacion").style.display = "none";
    document.getElementById("bloqueSeguimiento").style.display = "block";
    document.getElementById("txtEstadoWidget").textContent = "Enviando...";
    document.getElementById("spinnerWidget").style.display = "none"; 

    try {
        const res = await fetch('/api/pedidos/confirmar', {
            method: 'PUT',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ id_pedido: id })
        });
        const data = await res.json();

        if (data.success) {
            // Al confirmar, actualizamos visualmente el estado
            actualizarTextoWidget('Recibido');
        }
    } catch(e) { console.error(e); }
};

function actualizarTextoWidget(estado) {
    const widget = document.getElementById("widgetPedido");
    if(!widget || widget.style.display === 'none') return;

    document.getElementById("bloqueConfirmacion").style.display = "none";
    document.getElementById("bloqueSeguimiento").style.display = "block";
    
    const txtEstado = document.getElementById("txtEstadoWidget");
    const txtDetalle = document.getElementById("txtDetalleWidget");
    const spinner = document.getElementById("spinnerWidget");
    if(spinner) spinner.style.display = "none"; 

    if (estado === 'Recibido') {
        txtEstado.textContent = "Recibido";
        txtEstado.className = "fw-bold text-dark";
        
        // --- AQUÍ MOSTRAMOS LA FECHA ---
        const fechaProg = sessionStorage.getItem("pedido_fecha_prog");
        let mensaje = "Esperando confirmación de cocina...";
        
        if(fechaProg) {
            const f = new Date(fechaProg);
            const fechaStr = f.toLocaleDateString('es-CL');
            const horaStr = f.toLocaleTimeString('es-CL', {hour: '2-digit', minute:'2-digit'});
            mensaje += `<br><small class="text-primary fw-bold mt-1 d-block"><i class="bi bi-calendar-event"></i> Para: ${fechaStr} ${horaStr}</small>`;
        }
        txtDetalle.innerHTML = mensaje;
        
    } else if (estado === 'En cocina') {
        txtEstado.textContent = "En Cocina";
        txtEstado.className = "fw-bold text-warning";
        txtDetalle.textContent = "Tu pedido se está preparando";
    } else if (estado === 'Listo') {
        txtEstado.textContent = "Listo";
        txtEstado.className = "fw-bold text-success";
        txtDetalle.textContent = "Pedido empaquetado";
    } else if (estado === 'En camino') {
        txtEstado.textContent = "En Camino";
        txtEstado.className = "fw-bold text-primary";
        txtDetalle.textContent = "Repartidor en ruta";
    } else if (estado === 'Entregado') {
        txtEstado.textContent = "Entregado";
        txtEstado.className = "fw-bold text-success";
        txtDetalle.textContent = "¡Gracias por tu compra!";
        document.getElementById("btnCerrarWidget").style.display = "inline-block";
        sessionStorage.removeItem("pedido_activo_id");
        sessionStorage.removeItem("pedido_fecha_prog"); // Limpiamos fecha
        setTimeout(() => { widget.style.display = "none"; }, 5000);
    }
}

window.cancelarPedidoActivo = async function() {
    const widget = document.getElementById("widgetPedido");
    const id = sessionStorage.getItem("pedido_activo_id");
    const confirm = await Swal.fire({title: '¿Cancelar?', icon: 'warning', showCancelButton: true, confirmButtonColor: '#d33', confirmButtonText: 'Sí, cancelar'});
    
    if (confirm.isConfirmed) {
        try {
            const res = await fetch('/api/pedidos/cancelar', {
                method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ id_pedido: id })
            });
            const data = await res.json();
            if (data.success) {
                Swal.fire("Cancelado", "Pedido anulado.", "success");
                widget.style.display = "none";
                sessionStorage.removeItem("pedido_activo_id");
                sessionStorage.removeItem("pedido_fecha_prog");
                if(usuario && usuario.id_usuario) cargarIdsMisPedidos(usuario.id_usuario);
            } else { Swal.fire("Error", data.message, "error"); }
        } catch (e) { console.error(e); }
    }
};

window.ocultarWidget = function() { document.getElementById("widgetPedido").style.display = "none"; };

function verificarPedidoActivoStorage() {
    const id = sessionStorage.getItem("pedido_activo_id");
    if (id) {
        // Consultamos estado al servidor para saber qué mostrar
        fetch(`/api/pedidos/estado/${id}`)
            .then(r => r.json())
            .then(data => {
                if(data.success && data.estado !== 'Cancelado' && data.estado !== 'Entregado') {
                    const widget = document.getElementById("widgetPedido");
                    if(widget) {
                        widget.style.display = "block";
                        document.getElementById("wpId").textContent = id;
                        
                        if(data.estado === 'Pendiente') {
                            document.getElementById("bloqueConfirmacion").style.display = "block";
                            document.getElementById("bloqueSeguimiento").style.display = "none";
                        } else {
                            // Si ya está avanzado, guardamos la fecha que trajo el backend por si acaso
                            if(data.fecha_programada) sessionStorage.setItem("pedido_fecha_prog", data.fecha_programada);
                            actualizarTextoWidget(data.estado);
                        }
                    }
                } else {
                    sessionStorage.removeItem("pedido_activo_id");
                }
            })
            .catch(e => console.error(e));
    }
}

// --- SOCKETS ---
async function cargarIdsMisPedidos(idUsuario) {
    try {
        const res = await fetch(`/api/pedidos/usuario/${idUsuario}`);
        const data = await res.json();
        if (data.success) misPedidosIds = data.pedidos.map(p => String(p.id_pedido));
    } catch(e) { console.error(e); }
}
function conectarSocketNotificaciones() {
    const socket = io();
    socket.on('actualizacion_pedido', (data) => {
        // Validar si es mi pedido activo
        const idActivo = sessionStorage.getItem("pedido_activo_id");
        if (misPedidosIds.includes(String(data.id)) || (idActivo && String(idActivo) === String(data.id))) {
            actualizarTextoWidget(data.estado);
            if(navigator.vibrate) navigator.vibrate([200]);
            
            // Pequeño toast informativo también
            const Toast = Swal.mixin({toast: true, position: 'top-end', showConfirmButton: false, timer: 3000});
            Toast.fire({icon: 'info', title: `Pedido #${data.id}: ${data.estado}`});
        }
    });
}