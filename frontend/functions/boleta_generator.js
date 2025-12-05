window.generarBoletaPDF = function(pedido) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ width: 80, height: 200 }); 

    // ENCABEZADO
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("EL BAJÓN", 40, 10, { align: "center" });

    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.text("Comida Rápida & Delivery", 40, 15, { align: "center" });
    doc.text("RUT: 77.123.456-K", 40, 19, { align: "center" });
    doc.text("-------------------------------------------", 40, 22, { align: "center" });

    //  DATOS CLIENTE
    const fecha = new Date(pedido.fecha || new Date()).toLocaleString('es-CL');
    doc.setFontSize(9);
    doc.text(`N° Pedido: #${pedido.id_pedido || 'Nuevo'}`, 5, 28);
    doc.text(`Fecha: ${fecha}`, 5, 33);
    doc.text(`Cliente: ${pedido.nombre_cliente}`, 5, 38);
    
    //  TABLA PRODUCTOS
    let yPos = 45;
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.text("Cant", 5, yPos);
    doc.text("Producto", 20, yPos);
    doc.text("Total", 75, yPos, { align: "right" });
    
    doc.line(5, yPos + 2, 75, yPos + 2); 
    yPos += 7;

    doc.setFont("helvetica", "normal");

    // Solo listamos los PRODUCTOS reales (No el envío)
    if (pedido.items && Array.isArray(pedido.items)) {
        pedido.items.forEach(item => {
            // Precio unitario con IVA para la lista
            const precioConIva = Math.round(item.precio * 1.19);
            const totalLinea = precioConIva * item.cantidad;

            let nombreProd = item.nombre || "Producto";
            if (nombreProd.length > 18) nombreProd = nombreProd.substring(0, 18) + "..";

            doc.text(`${item.cantidad}`, 5, yPos);
            doc.text(nombreProd, 20, yPos);
            doc.text(`$${totalLinea.toLocaleString('es-CL')}`, 75, yPos, { align: "right" });
            yPos += 5;
        });
    }

    doc.text("-------------------------------------------", 40, yPos, { align: "center" });
    yPos += 5;

    // CÁLCULO DE TOTALES
    const totalPagar = parseInt(pedido.total); // Total Final (Con todo)
    const costoEnvio = pedido.costo_envio || 0; // Extraemos el envío
    
    // Matemática inversa para desglosar
    const totalProductosConIva = totalPagar - costoEnvio;
    const netoProductos = Math.round(totalProductosConIva / 1.19);
    const iva = totalProductosConIva - netoProductos;

    doc.setFontSize(9);
    
    // Neto
    doc.text("Neto:", 40, yPos, { align: "right" });
    doc.text(`$${netoProductos.toLocaleString('es-CL')}`, 75, yPos, { align: "right" });
    yPos += 5;

    // IVA
    doc.text("IVA (19%):", 40, yPos, { align: "right" });
    doc.text(`$${iva.toLocaleString('es-CL')}`, 75, yPos, { align: "right" });
    yPos += 5;

    // Delivery (Solo si existe)
    if (costoEnvio > 0) {
        doc.text("Delivery:", 40, yPos, { align: "right" });
        doc.text(`$${costoEnvio.toLocaleString('es-CL')}`, 75, yPos, { align: "right" });
        yPos += 5;
    }

    // Total Final
    yPos += 2;
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("TOTAL:", 40, yPos, { align: "right" });
    doc.text(`$${totalPagar.toLocaleString('es-CL')}`, 75, yPos, { align: "right" });
    yPos += 10;

    //  PIE
    doc.setFontSize(8);
    doc.setFont("helvetica", "italic");
    doc.text("¡Gracias por preferirnos!", 40, yPos, { align: "center" });
    
    doc.save(`Boleta_${pedido.id_pedido}.pdf`);
};