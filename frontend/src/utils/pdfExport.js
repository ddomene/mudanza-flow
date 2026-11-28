import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { PRIORITIES } from '../constants/options';

/**
 * Generates an invoice-style PDF document for moving items categorized by status.
 *
 * @param {Object} options
 * @param {Array} options.items - List of moving items
 * @param {Object} options.stats - Global moving statistics (budget, spent, etc.)
 * @param {Array} [options.monthlyExpenses] - Optional monthly expenses
 */
export function exportItemsInvoicePdf({ items = [], stats = null, monthlyExpenses = [] }) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const now = new Date();
  const dateStr = now.toLocaleDateString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
  const timeStr = now.toLocaleTimeString('es-ES', {
    hour: '2-digit',
    minute: '2-digit'
  });
  const invoiceNumber = `FAC-MUD-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;

  const budget = stats?.budget || 0;
  const spentTotal = stats?.spentTotal || 0;
  const estimatedPending = stats?.estimatedPending || 0;
  const totalOverall = spentTotal + estimatedPending;
  const remainingBudget = budget - spentTotal;

  // ------------------------------------------------------------------
  // 1. Header: Professional Dark Indigo Banner
  // ------------------------------------------------------------------
  doc.setFillColor(30, 27, 75); // Deep Indigo (#1e1b4b)
  doc.rect(0, 0, 210, 36, 'F');

  // Accent Line
  doc.setFillColor(99, 102, 241); // Indigo 500
  doc.rect(0, 36, 210, 2, 'F');

  // Title & Brand
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('MUDANZAFLOW', 14, 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(199, 210, 254);
  doc.text('FACTURA PROFORMA & CONTROL DE LIQUIDACIÓN DE MUDANZA', 14, 22);
  doc.setFontSize(7.5);
  doc.setTextColor(165, 180, 252);
  doc.text('Desglose pormenorizado de compras, mobiliario y estancias por estado', 14, 28);

  // Invoice Number & Date (Right aligned in banner)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(255, 255, 255);
  doc.text('FACTURA DE COMPRAS', 196, 14, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(224, 231, 255);
  doc.text(`Nº Documento: ${invoiceNumber}`, 196, 21, { align: 'right' });
  doc.text(`Fecha de Emisión: ${dateStr} - ${timeStr}`, 196, 27, { align: 'right' });

  // ------------------------------------------------------------------
  // 2. Billing & Destination Info + Financial Summary
  // ------------------------------------------------------------------
  let currentY = 44;

  // Box 1: Destination / Project info
  doc.setFillColor(248, 250, 252); // slate-50
  doc.setDrawColor(226, 232, 240); // slate-200
  doc.roundedRect(14, currentY, 88, 27, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('DATOS DE LA MUDANZA / PROYECTO:', 18, currentY + 6);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Nuevo Hogar Familiar', 18, currentY + 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Dotación de Mobiliario, Bricolaje y Enseres', 18, currentY + 17);
  doc.text(`Total Artículos Registrados: ${items.length} unidades`, 18, currentY + 22);

  // Box 2: Financial Summary (Mini KPIs)
  doc.roundedRect(108, currentY, 88, 27, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('ESTADO PRESUPUESTARIO:', 112, currentY + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(51, 65, 85);
  doc.text('Presupuesto Asignado:', 112, currentY + 12);
  doc.setFont('helvetica', 'bold');
  doc.text(`${budget.toFixed(2)} €`, 192, currentY + 12, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.text('Total Comprado (Gasto Real):', 112, currentY + 17);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(37, 99, 235);
  doc.text(`${spentTotal.toFixed(2)} €`, 192, currentY + 17, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);
  doc.text('Total Pendiente Estimado:', 112, currentY + 22);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(217, 119, 6);
  doc.text(`${estimatedPending.toFixed(2)} €`, 192, currentY + 22, { align: 'right' });

  currentY += 33;

  // ------------------------------------------------------------------
  // 3. Status Groups
  // ------------------------------------------------------------------
  const statusGroups = [
    {
      id: 'received',
      title: 'ESTADO 1: RECIBIDO / ENTREGADO EN DOMICILIO',
      color: [5, 150, 105], // Emerald 600
      tag: 'RECIBIDO'
    },
    {
      id: 'shipped',
      title: 'ESTADO 2: EN CAMINO / EN TRÁNSITO',
      color: [67, 56, 202], // Indigo 700
      tag: 'EN CAMINO'
    },
    {
      id: 'purchased',
      title: 'ESTADO 3: COMPRADO / PAGADO',
      color: [37, 99, 235], // Blue 600
      tag: 'COMPRADO'
    },
    {
      id: 'cart',
      title: 'ESTADO 4: EN CARRITO / LISTO PARA PAGO',
      color: [217, 119, 6], // Amber 600
      tag: 'EN CARRITO'
    },
    {
      id: 'pending',
      title: 'ESTADO 5: PENDIENTE DE COMPRA / EN ESTUDIO',
      color: [71, 85, 105], // Slate 600
      tag: 'PENDIENTE'
    }
  ];

  // Helper for footer on every page
  const drawPageFooter = () => {
    const pageNumber = doc.internal.getCurrentPageInfo().pageNumber;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `MudanzaFlow | Factura Proforma y Albarán de Compras | Generado el ${dateStr}`,
      14,
      290
    );
    doc.text(`Página ${pageNumber}`, 196, 290, { align: 'right' });
  };

  if (items.length === 0) {
    // Empty state table
    autoTable(doc, {
      startY: currentY,
      theme: 'grid',
      head: [
        [
          {
            content: 'LISTA DE ARTÍCULOS - SIN ELEMENTOS REGISTRADOS',
            colSpan: 2,
            styles: {
              fillColor: [71, 85, 105],
              textColor: [255, 255, 255],
              fontStyle: 'bold',
              fontSize: 8.5,
              halign: 'left'
            }
          }
        ],
        ['Estado', 'Descripción']
      ],
      body: [
        [
          'Vacío',
          'Actualmente no hay artículos registrados en la lista de compras. Añade artículos desde la web para verlos desglosados automáticamente en esta factura por cada estado (Pendiente, Carrito, Comprado, En Camino, Recibido).'
        ]
      ],
      styles: {
        fontSize: 8,
        cellPadding: 4,
        textColor: [51, 65, 85],
        lineColor: [226, 232, 240]
      },
      headStyles: {
        fillColor: [241, 245, 249],
        textColor: [51, 65, 85],
        fontStyle: 'bold'
      },
      margin: { left: 14, right: 14 },
      didDrawPage: drawPageFooter
    });
    currentY = doc.lastAutoTable.finalY + 8;
  } else {
    // Render each status group
    statusGroups.forEach((grp) => {
      const groupItems = items.filter((i) => (i.status || 'pending') === grp.id);

      if (groupItems.length === 0) {
        return; // Skip empty groups to keep the invoice concise and clean
      }

      const groupSubtotal = groupItems.reduce((acc, curr) => {
        const val = curr.actualPrice > 0 ? curr.actualPrice : (curr.estimatedPrice || 0);
        return acc + Number(val);
      }, 0);

      const tableRows = groupItems.map((item, idx) => {
        const priorityLabel = PRIORITIES[item.priority]?.label.split(' ')[0] || item.priority || 'Normal';
        const estPrice = Number(item.estimatedPrice) || 0;
        const actPrice = Number(item.actualPrice) || 0;
        const finalPrice = actPrice > 0 ? actPrice : estPrice;

        let description = item.title;
        if (item.notes) {
          description += `\nObs: ${item.notes}`;
        }
        if (item.assignee) {
          description += ` (Asignado: ${item.assignee})`;
        }

        return [
          String(idx + 1),
          description,
          item.room || 'General',
          item.store || '-',
          priorityLabel,
          `${estPrice.toFixed(2)} €`,
          actPrice > 0 ? `${actPrice.toFixed(2)} €` : '-',
          `${finalPrice.toFixed(2)} €`
        ];
      });

      // Subtotal row for this group
      tableRows.push([
        {
          content: `SUBTOTAL ${grp.tag} (${groupItems.length} art.):`,
          colSpan: 7,
          styles: {
            halign: 'right',
            fontStyle: 'bold',
            textColor: [51, 65, 85],
            fillColor: [248, 250, 252]
          }
        },
        {
          content: `${groupSubtotal.toFixed(2)} €`,
          styles: {
            halign: 'right',
            fontStyle: 'bold',
            textColor: grp.color,
            fillColor: [248, 250, 252]
          }
        }
      ]);

      autoTable(doc, {
        startY: currentY,
        theme: 'grid',
        head: [
          [
            {
              content: `${grp.title}  —  [${groupItems.length} ${groupItems.length === 1 ? 'artículo' : 'artículos'}]  —  Subtotal: ${groupSubtotal.toFixed(2)} €`,
              colSpan: 8,
              styles: {
                fillColor: grp.color,
                textColor: [255, 255, 255],
                fontStyle: 'bold',
                fontSize: 8.5,
                halign: 'left',
                cellPadding: 2.5
              }
            }
          ],
          ['#', 'Artículo / Descripción', 'Estancia', 'Tienda', 'Prioridad', 'P. Estim.', 'P. Real', 'Total']
        ],
        body: tableRows,
        styles: {
          fontSize: 7.2,
          cellPadding: 2,
          textColor: [30, 41, 59],
          lineColor: [226, 232, 240],
          lineWidth: 0.1
        },
        headStyles: {
          fillColor: [241, 245, 249],
          textColor: [51, 65, 85],
          fontStyle: 'bold',
          fontSize: 7.2,
          halign: 'left'
        },
        columnStyles: {
          0: { cellWidth: 7, halign: 'center' },
          1: { cellWidth: 64 },
          2: { cellWidth: 26 },
          3: { cellWidth: 24 },
          4: { cellWidth: 17, halign: 'center' },
          5: { cellWidth: 15, halign: 'right' },
          6: { cellWidth: 15, halign: 'right' },
          7: { cellWidth: 18, halign: 'right', fontStyle: 'bold' }
        },
        alternateRowStyles: {
          fillColor: [252, 253, 254]
        },
        margin: { left: 14, right: 14 },
        didDrawPage: drawPageFooter
      });

      currentY = doc.lastAutoTable.finalY + 6;
    });
  }

  // ------------------------------------------------------------------
  // 3.1 Optional Monthly Expenses Section (if any registered)
  // ------------------------------------------------------------------
  if (monthlyExpenses && monthlyExpenses.length > 0) {
    const monthlyTotal = monthlyExpenses.reduce((sum, e) => {
      const actual = Number(e.actualAmount) || 0;
      const estimated = Number(e.estimatedAmount) || 0;
      return sum + (actual > 0 ? actual : estimated);
    }, 0);

    const expenseRows = monthlyExpenses.map((exp, idx) => {
      const concept = exp.title || exp.concept || 'Sin concepto';
      const isPaid = exp.status === 'paid' || Boolean(exp.isPaid);
      const est = Number(exp.estimatedAmount) || 0;
      const act = Number(exp.actualAmount) || 0;
      const total = act > 0 ? act : est;

      return [
        String(idx + 1),
        concept + (exp.notes ? ` (${exp.notes})` : ''),
        exp.month || '-',
        exp.category || 'Varios',
        isPaid ? 'Pagado' : 'Previsto',
        `${est.toFixed(2)} €`,
        act > 0 ? `${act.toFixed(2)} €` : '-',
        `${total.toFixed(2)} €`
      ];
    });

    expenseRows.push([
      {
        content: `SUBTOTAL GASTOS MENSUALES (${monthlyExpenses.length} reg.):`,
        colSpan: 7,
        styles: {
          halign: 'right',
          fontStyle: 'bold',
          textColor: [51, 65, 85],
          fillColor: [248, 250, 252]
        }
      },
      {
        content: `${monthlyTotal.toFixed(2)} €`,
        styles: {
          halign: 'right',
          fontStyle: 'bold',
          textColor: [124, 58, 237],
          fillColor: [248, 250, 252]
        }
      }
    ]);

    autoTable(doc, {
      startY: currentY,
      theme: 'grid',
      head: [
        [
          {
            content: `GASTOS MENSUALES VINCULADOS A LA MUDANZA  —  Subtotal: ${monthlyTotal.toFixed(2)} €`,
            colSpan: 8,
            styles: {
              fillColor: [109, 40, 217], // Purple 700
              textColor: [255, 255, 255],
              fontStyle: 'bold',
              fontSize: 8.5,
              halign: 'left',
              cellPadding: 2.5
            }
          }
        ],
        ['#', 'Concepto', 'Mes', 'Categoría', 'Estado', 'P. Estim.', 'P. Real', 'Total']
      ],
      body: expenseRows,
      styles: {
        fontSize: 7.2,
        cellPadding: 2,
        textColor: [30, 41, 59],
        lineColor: [226, 232, 240],
        lineWidth: 0.1
      },
      headStyles: {
        fillColor: [241, 245, 249],
        textColor: [51, 65, 85],
        fontStyle: 'bold',
        fontSize: 7.2,
        halign: 'left'
      },
      columnStyles: {
        0: { cellWidth: 7, halign: 'center' },
        1: { cellWidth: 64 },
        2: { cellWidth: 20 },
        3: { cellWidth: 24 },
        4: { cellWidth: 20, halign: 'center' },
        5: { cellWidth: 15, halign: 'right' },
        6: { cellWidth: 15, halign: 'right' },
        7: { cellWidth: 18, halign: 'right', fontStyle: 'bold' }
      },
      alternateRowStyles: {
        fillColor: [252, 253, 254]
      },
      margin: { left: 14, right: 14 },
      didDrawPage: drawPageFooter
    });

    currentY = doc.lastAutoTable.finalY + 6;
  }

  // ------------------------------------------------------------------
  // 4. Final Invoice Totals Summary Box
  // ------------------------------------------------------------------
  if (currentY > 235) {
    doc.addPage();
    currentY = 20;
  }

  const totalsBoxX = 110;
  const totalsBoxWidth = 86;
  const totalsBoxHeight = 44;

  // Box on Right: Official Totals
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(totalsBoxX, currentY, totalsBoxWidth, totalsBoxHeight, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('TOTALES DE LIQUIDACIÓN DE LA FACTURA', totalsBoxX + 4, currentY + 6);

  // Separator line
  doc.setDrawColor(226, 232, 240);
  doc.line(totalsBoxX + 4, currentY + 8, totalsBoxX + totalsBoxWidth - 4, currentY + 8);

  const baseImponible = totalOverall / 1.21;
  const ivaEstimado = totalOverall - baseImponible;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Base Imponible Estimada:', totalsBoxX + 4, currentY + 14);
  doc.setFont('helvetica', 'bold');
  doc.text(`${baseImponible.toFixed(2)} €`, totalsBoxX + totalsBoxWidth - 4, currentY + 14, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.text('I.V.A. 21% Desglosado (incluido):', totalsBoxX + 4, currentY + 20);
  doc.setFont('helvetica', 'bold');
  doc.text(`${ivaEstimado.toFixed(2)} €`, totalsBoxX + totalsBoxWidth - 4, currentY + 20, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.text('Total Comprado (Efectivo real):', totalsBoxX + 4, currentY + 26);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(37, 99, 235);
  doc.text(`${spentTotal.toFixed(2)} €`, totalsBoxX + totalsBoxWidth - 4, currentY + 26, { align: 'right' });

  // Highlight Box for Grand Total
  doc.setFillColor(30, 27, 75);
  doc.rect(totalsBoxX + 2, currentY + 30, totalsBoxWidth - 4, 11, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text('TOTAL GENERAL (COMPRAS):', totalsBoxX + 5, currentY + 37);
  doc.text(`${totalOverall.toFixed(2)} €`, totalsBoxX + totalsBoxWidth - 5, currentY + 37, { align: 'right' });

  // Box on Left: Budget & Legal notice
  const noteBoxWidth = 88;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, currentY, noteBoxWidth, totalsBoxHeight, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('BALANCE PRESUPUESTARIO & CONFORMIDAD:', 18, currentY + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(51, 65, 85);
  doc.text(`Presupuesto Total Inicial:`, 18, currentY + 13);
  doc.setFont('helvetica', 'bold');
  doc.text(`${budget.toFixed(2)} €`, 18 + noteBoxWidth - 8, currentY + 13, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.text(`Saldo Restante Disponible:`, 18, currentY + 19);
  doc.setFont('helvetica', 'bold');
  if (remainingBudget >= 0) {
    doc.setTextColor(5, 150, 105); // Green
  } else {
    doc.setTextColor(225, 29, 72); // Red
  }
  doc.text(`${remainingBudget.toFixed(2)} €`, 18 + noteBoxWidth - 8, currentY + 19, { align: 'right' });

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(6.8);
  doc.setTextColor(100, 116, 139);
  doc.text('Documento oficial generado para el control de mudanza y albaranes.', 18, currentY + 28);
  doc.text('Comprobante emitido automáticamente por la plataforma MudanzaFlow.', 18, currentY + 33);
  doc.text('Conforme para recepción y comprobación de inventario.', 18, currentY + 38);

  // Final Page Count Pass
  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    // Draw white rectangle behind page count to prevent overlap
    doc.setFillColor(255, 255, 255);
    doc.rect(170, 286, 28, 6, 'F');
    doc.text(`Página ${i} de ${totalPages}`, 196, 290, { align: 'right' });
  }

  // Trigger browser download
  const filename = `Factura_Mudanza_${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}.pdf`;
  doc.save(filename);
}

