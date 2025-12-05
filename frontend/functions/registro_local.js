// En functions/registro_local.js

document.getElementById("formLocal").addEventListener("submit", async (e) => {
    e.preventDefault();

    const nombre = document.getElementById("nombre").value.trim();
    const direccion = document.getElementById("direccion").value.trim();
    const telefono = document.getElementById("telefono").value.trim();
    const ciudad = document.getElementById("ciudad").value.trim();
    const region = document.getElementById("region").value.trim();

    // AHORA VALIDAMOS TAMBIÉN EL TELÉFONO
    if (!nombre || !direccion || !telefono || !ciudad || !region) {
        Swal.fire("Atención", "Todos los campos son obligatorios, incluido el teléfono.", "warning");
        return;
    }

    try {
        const response = await fetch("/api/local/registrar", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ nombre, direccion, telefono, ciudad, region })
        });

        const data = await response.json();

        if (data.success) {
            Swal.fire({
                icon: "success",
                title: "Local Registrado",
                text: "El local se ha guardado correctamente."
            }).then(() => {
                document.getElementById("formLocal").reset();
            });
        } else {
            Swal.fire("Error", data.message, "error");
        }

    } catch (error) {
        console.error(error);
        Swal.fire("Error", "No se pudo conectar con el servidor", "error");
    }
});