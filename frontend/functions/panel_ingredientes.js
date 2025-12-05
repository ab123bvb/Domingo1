// --- Seguridad ---
const usuario = JSON.parse(sessionStorage.getItem("usuarioSesion"));
if (!usuario || usuario.rol !== 'admin') {
    alert("Solo administradores tienen acceso a este panel.")
    window.location.href = "login.html";
}

/*************** UTILIDADES ***************/
function formatearPrecioCompra(valor) {
  if (valor == null || isNaN(valor)) return "$0";
  return new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: "CLP",
    minimumFractionDigits: 0
  }).format(Number(valor));
}

function formatearPrecioUnitario(valor) {
  if (valor == null || isNaN(valor)) return "$0.00";
  return new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: "CLP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(valor);
}

function mostrarSeccion(tipo) {
  document.getElementById("seccion-ingredientes").classList.add("d-none");
  document.getElementById("seccion-stock").classList.add("d-none");
  document.getElementById(`seccion-${tipo}`).classList.remove("d-none");
}

/*************** CRUD INGREDIENTES ***************/
const formIngrediente = document.getElementById("formIngrediente");
const tablaIngredientes = document.getElementById("tablaIngredientes");

async function cargarIngredientes() {
  const res = await fetch("http://158.23.162.69:8888/api/ingredientes/listar");
  const data = await res.json();
  tablaIngredientes.innerHTML = "";

  if (data.success) {
    data.ingredientes.forEach((i) => {
      // Lógica visual para 'Es extra'
      const esExtraTexto = (i.es_extra === 1) ? '<span class="badge bg-info text-dark">Sí</span>' : '<span class="text-muted">No</span>';
      const precioExtraTexto = (i.es_extra === 1) ? formatearPrecioCompra(i.precio_extra) : '-';

      tablaIngredientes.innerHTML += `
        <tr>
          <td>${i.id_ingredientes}</td>
          <td>${i.nombre}</td>
          <td>${i.unidad}</td>
          <td>${i.tipo_unidad_compra}</td>
          <td>${formatearPrecioCompra(i.precio_compra)}</td>
          <td>${formatearPrecioUnitario(i.precio_unitario)}</td>
          
          <td class="text-center">${esExtraTexto}</td>
          <td>${precioExtraTexto}</td>
          
          <td>${i.disponible}</td>
          <td>
            <button class="btn btn-sm btn-outline-warning me-2" onclick="editarIngrediente(${i.id_ingredientes})">Editar</button>
            <button class="btn btn-sm btn-outline-danger" onclick="cambiarEstado(${i.id_ingredientes}, '${i.disponible}')">
              ${i.disponible === "Disponible" ? "Desactivar" : "Restaurar"}
            </button>
          </td>
        </tr>`;
    });
  }
}

formIngrediente.addEventListener("submit", async (e) => {
  e.preventDefault();

  // CAPTURA DE DATOS BÁSICOS
  const nombre = document.getElementById("nombre").value.trim();
  const unidad = document.getElementById("unidad").value;
  const tipo_unidad_compra = document.getElementById("tipo_unidad_compra").value;
  const precioRaw = document.getElementById("precio_compra").value.trim();

  // CAPTURA DE DATOS EXTRA (NUEVO)
  const es_extra = document.getElementById("es_extra").value; // "0" o "1"
  const precioExtraRaw = document.getElementById("precio_extra").value.trim();

  // --- VALIDACIONES ---
  if (!nombre || !unidad || !tipo_unidad_compra) {
    return alert("Complete todos los campos básicos correctamente.");
  }

  if (!precioRaw) return alert("Ingrese el precio de compra.");

  // Validar enteros sin puntos ni comas
  if (precioRaw.includes(",") || precioRaw.includes(".")) {
    return alert("El precio de compra debe ser un número ENTERO sin coma ni punto.");
  }

  const precio_compra = parseInt(precioRaw);
  if (isNaN(precio_compra) || precio_compra < 0) {
    return alert("Ingrese un precio de compra válido.");
  }

  // Validar precio extra
  let precio_extra = 0;
  if (precioExtraRaw) {
      if (precioExtraRaw.includes(",") || precioExtraRaw.includes(".")) {
          return alert("El precio extra debe ser entero.");
      }
      precio_extra = parseInt(precioExtraRaw);
  }

  // Lógica de negocio: Si dice que ES EXTRA, debería tener precio > 0 
  if (es_extra === "1" && precio_extra <= 0) {
      if(!confirm("Marcaste este ingrediente como 'Extra' pero el precio es $0. ¿Es correcto?")) {
          return;
      }
  }

  // cuerpo que se envía al backend
  const body = {
    nombre,
    unidad,
    precio_compra,
    tipo_unidad_compra,
    precio_extra,  
    es_extra      
  };

  // PETICIÓN CREATE/UPDATE
  try {
    let res;

    if (formIngrediente.dataset.editId) {
      // ------ MODO EDITAR ------
      const id = formIngrediente.dataset.editId;
      res = await fetch(`http://158.23.162.69:8888/api/ingredientes/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });

    } else {
      // ------ MODO CREAR ------
      res = await fetch("http://158.23.162.69:8888/api/ingredientes/registrar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
    }

    const data = await res.json();
    alert(data.message);

    if (data.success) {
      // REFRESCAR INTERFAZ
      await cargarIngredientes();
      await cargarIngredientesSelect();

      if (selectLocal && selectLocal.value) {
        await listarStock(selectLocal.value);
      }
      
      // RESETEAR FORMULARIO
      resetFormulario();
    }

  } catch (error) {
    console.error("Error al registrar/actualizar ingrediente:", error);
    alert("Error del servidor. Intenta nuevamente.");
  }
});

// Función auxiliar para limpiar formulario y botones
function resetFormulario() {
    formIngrediente.reset();
    delete formIngrediente.dataset.editId;

    const btn = formIngrediente.querySelector("button[type='submit']");
    btn.textContent = "Registrar Ingrediente";
    btn.classList.remove("btn-success");
    btn.classList.add("btn-primary");
    
    document.getElementById("contenedorCancelar").style.display = "none";
    
    // Reset inputs visuales específicos
    document.getElementById("es_extra").value = "0";
    document.getElementById("precio_extra").value = "0";
    document.getElementById("hintPrecioUnit").textContent = "*Recordatorio* El precio unitario se calculará automáticamente en el sistema.";
}


/*************** CÁLCULO DE PRECIO UNITARIO EN TIEMPO REAL ***************/
const inputPrecio = document.getElementById("precio_compra");
const selectTipoCompra = document.getElementById("tipo_unidad_compra");
const selectUnidadBase = document.getElementById("unidad");
const hintPrecioUnit = document.getElementById("hintPrecioUnit");

function actualizarVistaPrecioUnitario() {
  const precioCompra = parseFloat(inputPrecio.value);
  const tipoCompra = selectTipoCompra.value;
  const unidadBase = selectUnidadBase.value;

  if (isNaN(precioCompra) || !tipoCompra || !unidadBase) {
    hintPrecioUnit.textContent = "El precio por unidad base se calculará automáticamente.";
    return;
  }

  let precioUnitario = precioCompra;
  if (tipoCompra === "kg" || tipoCompra === "lt") {
    precioUnitario = precioCompra / 1000;
  }

  const simboloUnidad = unidadBase === "g" ? "gramo" :
                        unidadBase === "ml" ? "mililitro" : "unidad";

  hintPrecioUnit.textContent = `Precio estimado por ${simboloUnidad}: ${formatearPrecioUnitario(precioUnitario)} (automático)`;
}

[inputPrecio, selectTipoCompra, selectUnidadBase].forEach(el => {
  el.addEventListener("input", actualizarVistaPrecioUnitario);
});


async function editarIngrediente(id) {
  try {
    const res = await fetch(`http://158.23.162.69:8888/api/ingredientes/${id}`);
    const data = await res.json();

    if (data.success && data.ingrediente) {
      const ing = data.ingrediente;
      
      // Rellenar campos básicos
      document.getElementById("nombre").value = ing.nombre;
      document.getElementById("unidad").value = ing.unidad;
      document.getElementById("precio_compra").value = Number(ing.precio_compra).toFixed(0);
      document.getElementById("tipo_unidad_compra").value = ing.tipo_unidad_compra;
      
      // Rellenar campos NUEVOS (Extra)
      // Aseguramos que si viene null sea 0
      document.getElementById("es_extra").value = ing.es_extra ? ing.es_extra : "0"; 
      document.getElementById("precio_extra").value = ing.precio_extra ? Number(ing.precio_extra).toFixed(0) : "0";

      // Modo edición
      formIngrediente.dataset.editId = id;

      const btn = formIngrediente.querySelector("button[type='submit']");
      btn.textContent = "Guardar Cambios";
      btn.classList.remove("btn-primary");
      btn.classList.add("btn-success");
      
      document.getElementById("contenedorCancelar").style.display = "block";
      
      // Actualizar el hint visual del precio unitario
      actualizarVistaPrecioUnitario();

    } else {
      alert("No se pudo obtener el ingrediente.");
    }
  } catch (error) {
    console.error("Error al cargar ingrediente:", error);
  }
}

const btnCancelar = document.getElementById("btnCancelar");
btnCancelar.addEventListener("click", resetFormulario); // Usamos la función auxiliar creada arriba


async function cambiarEstado(id, estadoActual) {
  const nuevoEstado = estadoActual === "Disponible" ? "No disponible" : "Disponible";
  const res = await fetch(`http://158.23.162.69:8888/api/ingredientes/estado/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ disponible: nuevoEstado })
  });
  const data = await res.json();
  alert(data.message);

  if (data.success) {
    await cargarIngredientes();
    await cargarIngredientesSelect();
    if (selectLocal && selectLocal.value) {
      await listarStock(selectLocal.value);
    }
  }
}

/*************** STOCK POR LOCAL (Sin cambios lógicos) ***************/
const formStock = document.getElementById("formStock");
const tablaStock = document.getElementById("tablaStock");
const selectLocal = document.getElementById("local");
const selectIngrediente = document.getElementById("ingredienteStock");

async function cargarLocales() {
  const res = await fetch("http://158.23.162.69:8888/api/admin/locales");
  const data = await res.json();
  if (data.success) {
    selectLocal.innerHTML = '<option value="">Seleccionar Local</option>';
    data.locales.forEach((l) => {
      selectLocal.innerHTML += `<option value="${l.id_local}">${l.nombre} - ${l.direccion} - ${l.ciudad}</option>`;
    });
  }
}

async function cargarIngredientesSelect() {
  const res = await fetch("http://158.23.162.69:8888/api/ingredientes/listar");
  const data = await res.json();
  if (data.success) {
    selectIngrediente.innerHTML = '<option value="">Seleccionar Ingrediente</option>';
    data.ingredientes
      .filter(i => i.disponible === "Disponible")
      .forEach((i) => {
        selectIngrediente.innerHTML += `<option value="${i.id_ingredientes}">${i.nombre}</option>`;
      });
  }
}

formStock.addEventListener("submit", async (e) => {
  e.preventDefault();
  const id_local = selectLocal.value;
  const id_ingrediente = selectIngrediente.value;
  const cantidadRaw = document.getElementById("cantidad").value.trim();

  if (!cantidadRaw) return alert("Ingrese una cantidad.");
  if (cantidadRaw.includes(".") || cantidadRaw.includes(",")) return alert("La cantidad debe ser un número ENTERO.");

  const stock = parseInt(cantidadRaw);
  if (isNaN(stock) || stock < 0) return alert("Ingrese una cantidad válida.");
  if (!id_local || !id_ingrediente) return alert("Debe seleccionar un local y un ingrediente.");

  const res = await fetch("http://158.23.162.69:8888/api/stock/asignar", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id_local, id_ingrediente, stock })
  });

  const data = await res.json();
  alert(data.message);

  if (data.success && id_local) {
    await listarStock(id_local);
    formStock.reset();
  }
});

async function listarStock(id_local) {
  const res = await fetch(`http://158.23.162.69:8888/api/stock/listar?id_local=${id_local}`);
  const data = await res.json();

  tablaStock.innerHTML = "";
  if (data.success) {
    data.stock.forEach((s) => {
      tablaStock.innerHTML += `
        <tr>
          <td>${s.nombre}</td>
          <td>${s.unidad}</td>
          <td>${parseInt(s.stock)}</td>
          <td>${formatearPrecioUnitario(s.precio_unitario)}</td>
        </tr>`;
    });
  }
}

/*************** INICIALIZACIÓN ***************/
document.addEventListener("DOMContentLoaded", () => {
  cargarIngredientes();
  cargarLocales();
  cargarIngredientesSelect();

  selectLocal.addEventListener("change", () => {
    if (selectLocal.value) listarStock(selectLocal.value);
    else tablaStock.innerHTML = "";
  });
});