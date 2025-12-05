const form = document.getElementById('registroForm');

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const id_local = document.getElementById("local").value;
  const rut = document.getElementById("rut").value.trim();
  const nombre = document.getElementById("nombre").value.trim();
  const apellido = document.getElementById("apellido").value.trim();
  const direccion = document.getElementById("direccion").value.trim();
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value.trim();
  const confirmPassword = document.getElementById("confirmPassword").value.trim();

  // ==========================
  // VALIDACIONES FRONTEND
  // ==========================

  if (!id_local || !rut || !nombre || !apellido || !direccion || !email || !password || !confirmPassword) {
    alert("Todos los campos son obligatorios, incluido el local.");
    return;
  }

  const validarRut = /^[0-9]{8}[0-9K]$/; // 8 dígitos + número o K
  if (!validarRut.test(rut.toUpperCase())) {
    alert("RUT inválido. Ingrese sin puntos ni guion.");
    return;
  }

  const validarLetrasEsp = /^[a-zA-ZÀ-ÿ\u00f1\u00d1\s]+$/; // Solo letras (incluye tildes y ñ)
  if (!validarLetrasEsp.test(nombre)) {
    alert("El nombre solo puede contener letras.");
    return;
  }
  if (!validarLetrasEsp.test(apellido)) {
    alert("El apellido solo puede contener letras.");
    return;
  }

  const validarEmail = /^[a-zA-Z0-9._%+-]+@[a-zA-Z]+\.[a-zA-Z]{2,}$/;
  if (!validarEmail.test(email)) {
    alert("Correo inválido. Formato correcto: usuario@gmail.com");
    return;
  }

  if (!email.endsWith("@gmail.com") && !email.endsWith("@outlook.com")) {
    alert("El correo debe terminar en @gmail.com o @outlook.com");
    return;
  }

  if (password.length < 8) {
    alert("La contraseña debe tener al menos 8 caracteres.");
    return;
  }

  if (password !== confirmPassword) {
    alert("Las contraseñas no coinciden.");
    return;
  }

  // ==========================
  // ENVÍO AL BACKEND
  // ==========================

  try {
    const response = await fetch("http://158.23.162.69:8888/api/admin/registrar_administrador", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id_local,
        rut,
        nombre,
        apellido,
        direccion,
        email,
        password
      })
    });

    if (!response.ok) {
      const errorJson = await response.json();
      throw new Error(errorJson.message || "Error en el servidor");
    }

    const data = await response.json();

    if (data.success) {
      alert(`¡${data.message}! Ya puedes iniciar sesión.`);
      window.location.href = "panel_administracion.html";
    } else {
      alert(data.message);
    }
  } catch (error) {
    alert(`Hubo un problema con el registro: ${error.message}. Intenta de nuevo.`);
  }
});
