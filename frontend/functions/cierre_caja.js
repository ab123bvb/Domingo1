const usuario = JSON.parse(sessionStorage.getItem("usuarioSesion"));
let totalesCargados = { efectivo: 0, sistema: 0, inicial: 0, global: 0 };

document.addEventListener("DOMContentLoaded", () => {
    if (!usuario || usuario.rol !== 'admin') {
        window.location.href = "login.html";
        return;
    }
    cargarDatos();
    cargarHistorial();
});

async function cargarDatos() {
    try {
        const idLocal = usuario.id_local || 1;
        const res = await fetch(`/api/caja/resumen/${idLocal}`);
        const data = await res.json();
        
        if(data.success) {
            const t = data.totales;
            
            totalesCargados.efectivo = parseFloat(t.total_efectivo || 0);
            totalesCargados.sistema = parseFloat(t.total_sistema || 0);
            totalesCargados.inicial = parseFloat(t.saldo_inicial || 0);
            
            // Total Global = (Inicial + Ventas Efectivo + Ventas Sistema)
            totalesCargados.global = totalesCargados.inicial + totalesCargados.efectivo + totalesCargados.sistema;

            // Mostrar en pantalla
            document.getElementById("lblInicial").textContent = fmtDinero(totalesCargados.inicial);
            document.getElementById("lblEfectivo").textContent = fmtDinero(totalesCargados.efectivo);
            document.getElementById("lblSistema").textContent = fmtDinero(totalesCargados.sistema);
            document.getElementById("lblGlobal").textContent = fmtDinero(totalesCargados.global);
            
            calcularFinal(); 
        }
    } catch(e) { console.error(e); }
}

window.calcularFinal = () => {
    const retiro = parseFloat(document.getElementById("montoRetiro").value || 0);
    
    // El dinero FÍSICO real en la caja es: (Lo que había ayer + Lo que vendí en efectivo hoy)
    const dineroFisicoTotal = totalesCargados.inicial + totalesCargados.efectivo;
    
    const queda = dineroFisicoTotal - retiro;
    
    const lbl = document.getElementById("lblQuedaEnCaja");
    lbl.textContent = fmtDinero(queda);

    if(queda < 0) {
        lbl.className = "text-danger fw-bold";
        lbl.textContent = "¡Error! (Saldo Negativo)";
    } else {
        lbl.className = "fw-bold text-dark";
    }
};

window.confirmarCierre = async () => {
    const retiroRaw = document.getElementById("montoRetiro").value;
    const obs = document.getElementById("observaciones").value;

    if (retiroRaw === "") {
        return Swal.fire({ icon: 'warning', title: 'Campo Vacío', text: 'Ingresa el monto a retirar (o 0).', target: document.getElementById('montoRetiro') });
    }
    const retiro = parseInt(retiroRaw);

    const confirm = await Swal.fire({
        title: '¿Cerrar Caja?',
        text: "Se guardará el registro y se reiniciarán los contadores.",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Sí, cerrar',
        confirmButtonColor: '#198754'
    });

    if (confirm.isConfirmed) {
        try {
            const res = await fetch('/api/caja/cerrar', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({
                    id_local: usuario.id_local || 1,
                    id_admin: usuario.id_administrador || usuario.id,
                    monto_retirado: retiro,
                    observaciones: obs
                })
            });
            const data = await res.json();

            if(data.success) {
                // Generamos el PDF con los datos frescos
                generarPDFCierre(data.totales, retiro, obs, data.id_cierre);
                
                Swal.fire("Caja Cerrada", "El reporte se ha descargado.", "success")
                    .then(() => location.reload());
            }
        } catch(e) { console.error(e); }
    }
};

async function cargarHistorial() {
    try {
        const res = await fetch(`/api/caja/historial/${usuario.id_local || 1}`);
        const data = await res.json();
        const tbody = document.getElementById("tbodyHistorial");
        tbody.innerHTML = ""; // Limpiar
        
        if(data.cierres && data.cierres.length > 0) {
            data.cierres.forEach(c => {
                const inicial = parseFloat(c.saldo_inicial || 0);
                const digital = parseFloat(c.total_sistema || 0);
                const efectivo = parseFloat(c.total_efectivo || 0);
                const retiro = parseFloat(c.monto_retirado || 0);
                const saldoFinal = parseFloat(c.total_en_caja || 0);
                const totalDeTodo = inicial + digital + efectivo;

                tbody.innerHTML += `
                    <tr>
                        <td>${new Date(c.fecha_hora_cierre).toLocaleString('es-CL')}</td>
                        <td class="fw-bold text-warning">${fmtDinero(inicial)}</td>
                        <td class="text-primary">${fmtDinero(digital)}</td>
                        <td class="text-success">${fmtDinero(efectivo)}</td>
                        <td class="fw-bold text-dark border-start border-end bg-light">${fmtDinero(totalDeTodo)}</td>
                        <td class="text-danger">-${fmtDinero(retiro)}</td>
                        <td class="fw-bold bg-light text-success border-start">${fmtDinero(saldoFinal)}</td>
                    </tr>
                `;
            });
        } else {
            tbody.innerHTML = `<tr><td colspan="7" class="text-center p-4 text-muted">No hay registros aún.</td></tr>`;
        }
    } catch(e) { console.error(e); }
}

function fmtDinero(monto) {
    return new Intl.NumberFormat('es-CL', {style: 'currency', currency: 'CLP'}).format(monto);
}

// ==========================================
//   GENERADOR DE PDF (ACTUALIZADO)
// ==========================================
function generarPDFCierre(totales, retiro, obs, id) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    // Encabezado
    doc.setFontSize(16);
    doc.text("REPORTE DE CIERRE DE CAJA", 105, 20, { align: "center" });
    doc.setFontSize(10);
    doc.text("EL BAJÓN", 105, 26, { align: "center" });
    
    // Datos Generales
    doc.text(`Fecha: ${new Date().toLocaleString()}`, 20, 40);
    doc.text(`Responsable: ${usuario.nombre}`, 20, 45);
    doc.text(`ID Cierre: #${id}`, 150, 40);

    // Variables numéricas
    const inicial = parseFloat(totales.saldo_inicial || 0);
    const sistema = parseFloat(totales.total_sistema || 0);
    const efectivo = parseFloat(totales.total_efectivo || 0);
    const retiroMonto = parseFloat(retiro || 0);
    
    // Cálculos coincidentes con la tabla HTML
    const totalGlobal = inicial + sistema + efectivo; // Suma de Todo
    const quedaEnCaja = (inicial + efectivo) - retiroMonto; // Solo Efectivo Físico

    // Tabla
    doc.autoTable({
        startY: 55,
        head: [['Concepto', 'Monto']],
        body: [
            ['(+) Fondo Inicial', fmtDinero(inicial)],
            ['(+) Ventas Digitales', fmtDinero(sistema)],
            ['(+) Ventas Efectivo', fmtDinero(efectivo)],
            ['(=) TOTAL ACUMULADO (Global)', fmtDinero(totalGlobal)],
            ['---------------------------------', '----------'],
            ['(-) Retiro de Efectivo', fmtDinero(retiroMonto)],
            ['(=) SALDO FINAL EN CAJA', fmtDinero(quedaEnCaja)],
        ],
        theme: 'grid',
        styles: { fontSize: 12, cellPadding: 3 },
        columnStyles: { 1: { halign: 'right', fontStyle: 'bold' } }
    });

    // Observaciones
    if(obs) {
        const finalY = doc.lastAutoTable.finalY + 10;
        doc.setFont("helvetica", "bold");
        doc.text("Observaciones:", 20, finalY);
        
        doc.setFont("helvetica", "normal");
        // Dividir texto largo para que no se salga de la hoja
        const splitObs = doc.splitTextToSize(obs, 170);
        doc.text(splitObs, 20, finalY + 7);
    }

    doc.save(`Cierre_Caja_${id}.pdf`);
}