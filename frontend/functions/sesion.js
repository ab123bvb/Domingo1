document.addEventListener("DOMContentLoaded", () => {
  const usuarioSesion = JSON.parse(sessionStorage.getItem("usuarioSesion"));
  const btnLogin = document.getElementById("btnLogin");
  const btnRegistro = document.getElementById("btnRegistro");
  const btnLogout = document.getElementById("btnLogout");

  // --- Validar rol y redirigir según corresponda ---
  if (usuarioSesion) {
    const rol = usuarioSesion.rol;

    // Solo los usuarios normales pueden estar en index.html
    if (rol === "admin") {
      window.location.href = "panel_administracion.html";
      return;
    }

    if (rol === "delivery") {
      window.location.href = "panel_delivery.html";
      return;
    }

    // Si es usuario normal, mantener sesión activa
    if (btnLogin) btnLogin.classList.add("d-none");
    if (btnRegistro) btnRegistro.classList.add("d-none");
    if (btnLogout) btnLogout.classList.remove("d-none");
  } else {
    // Sin sesión → mostrar botones de login y registro
    if (btnLogin) btnLogin.classList.remove("d-none");
    if (btnRegistro) btnRegistro.classList.remove("d-none");
    if (btnLogout) btnLogout.classList.add("d-none");
  }

  // --- Cerrar sesión ---
  if (btnLogout) {
    btnLogout.addEventListener("click", () => {
      sessionStorage.removeItem("usuarioSesion");
      alert("Sesión cerrada correctamente.");
      window.location.href = "login.html";
    });
  }
});
