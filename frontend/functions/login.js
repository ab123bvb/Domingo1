const errorDiv = document.getElementById('error');
const form = document.getElementById('loginForm');

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value.trim();

  // Validación básica
  if (!email || !password) {
    errorDiv.textContent = "Todos los campos son obligatorios.";
    errorDiv.style.display = "block";
    errorDiv.style.color = "red";
    return;
  }

  try {
    const response = await fetch('http://158.23.162.69:8888/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    if (!response.ok) {
      const errorJson = await response.json();
      throw new Error(errorJson.message || "Error en el servidor");
    }

    const data = await response.json();

    if (data.success) {
      sessionStorage.removeItem("pedido_activo_id"); 
      // Creamos un objeto ROBUSTO con toda la info  que guarda toda la información del usuario que acaba de inicar sesion
      const sessionData = {
        // Datos básicos
        nombre: data.nombre,
        apellido: data.apellido, // <--- Ahora sí se guardará
        email: email,
        rol: data.rol || 'usuario',
        
        // Identificadores (Guardamos el que venga según el rol)
        id: data.id_usuario || data.id_administrador || data.id_delivery,
        id_usuario: data.id_usuario,     // Específico para clientes
        id_delivery: data.id_delivery,   // Específico para repartidores
        
        // Datos de contacto (Para el checkout)
        direccion: data.direccion,        
        timestamp: new Date().toISOString()
      };

      //sessionStorage.setItem almacena los datos de sessionData en texto plano (JSON.stringify), 
      // y se le asigna una etiqueta/llave llamada usuarioSesion, para luego acceder desde sesion.js a los datos almacenados  
      sessionStorage.setItem("usuarioSesion", JSON.stringify(sessionData));
      alert(`Hola ${data.nombre}, ${data.message}`);

      switch (sessionData.rol) {
        case 'usuario':
          window.location.href = "index.html";
          break;
        case 'admin':
          window.location.href = "panel_administracion.html";
          break;
        case 'delivery':
          window.location.href = "panel_delivery.html";
          break;
        default:
          alert("Rol no reconocido. Contacta al administrador.");
          break;
      }

    } else {
      alert(data.message);
    }

  } catch (error) {
    alert(`Error al iniciar sesión: ${error.message}.`);
  }
});
