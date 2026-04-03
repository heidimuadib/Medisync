import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

export interface SaleRecord {
  id: string;
  saleDate: string;
  totalAmount: number;
  paymentType: string;
  cashReceived: number;
  changeGiven: number;
  cashierId: string;
  cashierName: string;
  cashierEmail: string;
  items?: Array<{
    productName: string;
    genericName?: string;
    quantity: number;
    sellPrice: number;
  }>;
}

interface SalesHistoryExportData {
  sales: SaleRecord[];
  startDate?: string;
  endDate?: string;
  cashierName?: string;
  generatedByName?: string;
  generatedByEmail?: string;
}

interface ProductReport {
  productId: string;
  productName: string;
  genericName: string;
  category: string;
  subcategory: string;
  timesSold: number;
  totalQuantity: number;
  totalRevenue: number;
  totalProfit: number;
  avgSellPrice: number;
  minSellPrice: number;
  maxSellPrice: number;
}

interface TimePeriodReport {
  periodStart: string;
  periodLabel: string;
  transactionCount: number;
  totalRevenue: number;
  totalProfit: number;
  avgTransactionValue: number;
  cashierCount: number;
}

interface SummaryStats {
  totalRevenue: number;
  totalProfit: number;
  profitMargin: number;
  totalTransactions: number;
  totalQuantity: number;
  avgTicket: number;
  totalProducts: number;
}

interface ExportData {
  products: ProductReport[];
  timePeriods: TimePeriodReport[];
  summaryStats: SummaryStats;
  startDate?: string;
  endDate?: string;
  timePeriod?: string;
  isAdmin?: boolean;
  generatedByName?: string;
  generatedByEmail?: string;
}

export const exportToPDF = (data: ExportData) => {
  const doc = new jsPDF();
  
  // Add title
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('POS Sales Report', 14, 20);
  
  // Add date range if provided
  if (data.startDate || data.endDate) {
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    const dateRange = `Period: ${data.startDate || 'All'} to ${data.endDate || 'All'}`;
    doc.text(dateRange, 14, 28);
  }
  
  // Add generation date & by
  doc.setFontSize(9);
  doc.text(`Generated: ${new Date().toLocaleString()}`, 14, data.startDate || data.endDate ? 34 : 28);
  if (data.generatedByName) {
    doc.text(`By: ${data.generatedByName} (${data.generatedByEmail || ''})`, 14, data.startDate || data.endDate ? 40 : 34);
  }
  
  // Add summary section
  let startY = 48; // Adjusted start position
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Summary', 14, startY);
  
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  startY += 6;
  doc.text(`Total Sales: ₱${data.summaryStats.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 14, startY);
  
  if (data.isAdmin) {
    startY += 5;
    doc.text(`Gross Profit: ₱${data.summaryStats.totalProfit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 14, startY);
    startY += 5;
    doc.text(`Overall Margin: ${data.summaryStats.profitMargin.toFixed(1)}%`, 14, startY);
  }
  
  startY += 5;
  doc.text(`Total Transactions: ${data.summaryStats.totalTransactions.toLocaleString()}`, 14, startY);
  startY += 5;
  doc.text(`Items Sold: ${data.summaryStats.totalQuantity.toLocaleString()}`, 14, startY);
  startY += 5;
  doc.text(`Average Ticket: ₱${data.summaryStats.avgTicket.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 14, startY);
  startY += 8;
  
  // Add products table
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Top Products by Revenue', 14, startY);
  startY += 6;
  
  const productColumns = [
    { header: 'Product', dataKey: 'productName' },
    { header: 'Category', dataKey: 'category' },
    { header: 'Times Sold', dataKey: 'timesSold' },
    { header: 'Quantity', dataKey: 'totalQuantity' },
    { header: 'Revenue', dataKey: 'totalRevenue' },
  ];

  if (data.isAdmin) {
    productColumns.push({ header: 'Profit', dataKey: 'totalProfit' });
  }
  
  const productData = data.products.map(p => ({
    productName: p.productName,
    category: p.category,
    timesSold: p.timesSold,
    totalQuantity: p.totalQuantity,
    totalRevenue: `₱${p.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    totalProfit: `₱${p.totalProfit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
  }));
  
  autoTable(doc, {
    startY: startY,
    head: [productColumns.map(col => col.header)],
    body: productData.map(row => productColumns.map(col => row[col.dataKey as keyof typeof row])),
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [59, 130, 246], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { top: 10, left: 14, right: 14 },
  });
  
  // Add new page for time period data if needed
  const finalY = (doc as any).lastAutoTable.finalY || startY + 20;
  if (finalY > 250 && data.timePeriods.length > 0) {
    doc.addPage();
    startY = 20;
  } else {
    startY = finalY + 10;
  }
  
  // Add time periods table
  if (data.timePeriods.length > 0) {
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(`Sales by ${data.timePeriod === 'daily' ? 'Day' : data.timePeriod === 'weekly' ? 'Week' : 'Month'}`, 14, startY);
    startY += 6;
    
    const periodColumns = [
      { header: 'Period', dataKey: 'periodLabel' },
      { header: 'Transactions', dataKey: 'transactionCount' },
      { header: 'Revenue', dataKey: 'totalRevenue' },
      { header: 'Avg Ticket', dataKey: 'avgTransactionValue' },
    ];
    
    const periodData = data.timePeriods.slice(0, 10).map(p => ({
      periodLabel: p.periodLabel,
      transactionCount: p.transactionCount,
      totalRevenue: `₱${p.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      avgTransactionValue: `₱${p.avgTransactionValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    }));
    
    autoTable(doc, {
      startY: startY,
      head: [periodColumns.map(col => col.header)],
      body: periodData.map(row => periodColumns.map(col => row[col.dataKey as keyof typeof row])),
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [59, 130, 246], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      margin: { top: 10, left: 14, right: 14 },
    });
  }
  
  // Add footer
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text(
      `Page ${i} of ${pageCount}`,
      doc.internal.pageSize.width / 2,
      doc.internal.pageSize.height - 10,
      { align: 'center' }
    );
  }
  
  // Save the PDF
  const fileName = `pos-sales-report_${new Date().toISOString().split('T')[0]}.pdf`;
  doc.save(fileName);
};

export const exportToExcel = (data: ExportData) => {
  const wb = XLSX.utils.book_new();
  
  // Prepare header rows
  const headerRows: any[][] = [
    ['POS Sales Report'],
    [],
  ];
  
  if (data.startDate || data.endDate) {
    headerRows.push([`Period: ${data.startDate || 'All'} to ${data.endDate || 'All'}`]);
  }
  
  headerRows.push([`Generated: ${new Date().toLocaleString()}`]);
  headerRows.push([]);
  
  // Add summary
  headerRows.push(['Summary']);
  headerRows.push([`Total Sales: ₱${data.summaryStats.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`]);
  
  if (data.isAdmin) {
    headerRows.push([`Gross Profit: ₱${data.summaryStats.totalProfit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`]);
    headerRows.push([`Gross Margin: ${data.summaryStats.profitMargin.toFixed(1)}%`]);
  }
  
  headerRows.push([`Total Transactions: ${data.summaryStats.totalTransactions.toLocaleString()}`]);
  headerRows.push([`Items Sold: ${data.summaryStats.totalQuantity.toLocaleString()}`]);
  headerRows.push([`Average Ticket: ₱${data.summaryStats.avgTicket.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`]);
  headerRows.push([]);
  
  // Add products section
  const productHeader = ['Product', 'Generic Name', 'Category', 'Times Sold', 'Quantity', 'Revenue'];
  if (data.isAdmin) productHeader.push('Profit');
  productHeader.push('Avg Price');
  
  headerRows.push(productHeader);
  
  const productRows = data.products.map(p => {
    const row = [
      p.productName,
      p.genericName || '',
      p.category,
      p.timesSold,
      p.totalQuantity,
      p.totalRevenue,
    ];
    if (data.isAdmin) row.push(p.totalProfit);
    row.push(p.avgSellPrice);
    return row;
  });
  
  const allRows = [...headerRows, ...productRows];
  
  // Create worksheet for products
  const ws = XLSX.utils.aoa_to_sheet(allRows);
  
  // Set column widths
  ws['!cols'] = [
    { wch: 30 }, // Product
    { wch: 25 }, // Generic Name
    { wch: 20 }, // Category
    { wch: 12 }, // Times Sold
    { wch: 12 }, // Quantity
    { wch: 15 }, // Revenue
    { wch: 12 }, // Avg Price
  ];
  
  XLSX.utils.book_append_sheet(wb, ws, 'Products');
  
  // Create time periods sheet if data exists
  if (data.timePeriods.length > 0) {
    const periodHeaderRows: any[][] = [
      [`Sales by ${data.timePeriod === 'daily' ? 'Day' : data.timePeriod === 'weekly' ? 'Week' : 'Month'}`],
      [],
      ['Period', 'Transactions', 'Revenue', 'Avg Ticket', 'Cashiers'],
    ];
    
    const periodRows = data.timePeriods.map(p => [
      p.periodLabel,
      p.transactionCount,
      p.totalRevenue,
      p.avgTransactionValue,
      p.cashierCount,
    ]);
    
    const periodAllRows = [...periodHeaderRows, ...periodRows];
    const wsPeriod = XLSX.utils.aoa_to_sheet(periodAllRows);
    
    wsPeriod['!cols'] = [
      { wch: 20 }, // Period
      { wch: 15 }, // Transactions
      { wch: 15 }, // Revenue
      { wch: 15 }, // Avg Ticket
      { wch: 12 }, // Cashiers
    ];
    
    XLSX.utils.book_append_sheet(wb, wsPeriod, 'Time Periods');
  }
  
  // Save the file
  const fileName = `pos-sales-report_${new Date().toISOString().split('T')[0]}.xlsx`;
  XLSX.writeFile(wb, fileName);
};

export const exportToCSV = (data: ExportData) => {
  let csv = 'POS Sales Report\n\n';
  csv += `Generated: ${new Date().toLocaleString()}\n`;
  if (data.generatedByName) {
    csv += `By: ${data.generatedByName} (${data.generatedByEmail || ''})\n`;
  }
  csv += `Period: ${data.startDate || 'All'} to ${data.endDate || 'All'}\n\n`;
  
  csv += 'Summary\n';
  csv += `Total Sales,₱${data.summaryStats.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\n`;
  
  if (data.isAdmin) {
    csv += `Gross Profit,₱${data.summaryStats.totalProfit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\n`;
    csv += `Gross Margin,${data.summaryStats.profitMargin.toFixed(1)}%\n`;
  }
  
  csv += `Total Transactions,${data.summaryStats.totalTransactions.toLocaleString()}\n`;
  csv += `Items Sold,${data.summaryStats.totalQuantity.toLocaleString()}\n`;
  csv += `Average Ticket,₱${data.summaryStats.avgTicket.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\n\n`;
  
  csv += 'Top Products by Revenue\n';
  let productHeader = 'Product,Generic Name,Category,Times Sold,Quantity,Revenue';
  if (data.isAdmin) productHeader += ',Profit';
  productHeader += ',Avg Price\n';
  csv += productHeader;
  
  data.products.forEach(p => {
    let row = `"${p.productName}","${p.genericName || ''}","${p.category}",${p.timesSold},${p.totalQuantity},${p.totalRevenue.toFixed(2)}`;
    if (data.isAdmin) row += `,${p.totalProfit.toFixed(2)}`;
    row += `,${p.avgSellPrice.toFixed(2)}\n`;
    csv += row;
  });
  
  if (data.timePeriods.length > 0) {
    csv += `\nSales by ${data.timePeriod === 'daily' ? 'Day' : data.timePeriod === 'weekly' ? 'Week' : 'Month'}\n`;
    csv += 'Period,Transactions,Revenue,Avg Ticket,Cashiers\n';
    data.timePeriods.forEach(p => {
      csv += `"${p.periodLabel}",${p.transactionCount},${p.totalRevenue.toFixed(2)},${p.avgTransactionValue.toFixed(2)},${p.cashierCount}\n`;
    });
  }
  
  // Create blob and download
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', `pos-sales-report_${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const exportSalesHistoryToPDF = (data: SalesHistoryExportData) => {
  const doc = new jsPDF();
  
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('POS Sales History', 14, 20);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  const dateRange = `Period: ${data.startDate || 'All Time'} to ${data.endDate || 'Present'}`;
  doc.text(dateRange, 14, 28);
  
  if (data.cashierName) {
    doc.text(`Cashier: ${data.cashierName}`, 14, 34);
  }
  
  doc.setFontSize(9);
  let currentY = data.cashierName ? 40 : 34;
  doc.text(`Generated: ${new Date().toLocaleString()}`, 14, currentY);
  
  if (data.generatedByName) {
    currentY += 6;
    doc.text(`By: ${data.generatedByName} (${data.generatedByEmail || ''})`, 14, currentY);
  }
  
  const finalStartY = currentY + 8;
  
  const columns = [
    { header: 'Date & Time', dataKey: 'saleDate' },
    { header: 'Sale ID', dataKey: 'id' },
    { header: 'Cashier', dataKey: 'cashierName' },
    { header: 'Items Sold', dataKey: 'items' },
    { header: 'Type', dataKey: 'paymentType' },
    { header: 'Amount', dataKey: 'totalAmount' },
  ];
  
  const tableData = data.sales.map(s => ({
    saleDate: new Date(s.saleDate).toLocaleString(),
    id: s.id.substring(0, 8),
    cashierName: s.cashierName,
    items: s.items?.map(item => `${item.productName} (${item.quantity})`).join(', ') || 'N/A',
    paymentType: s.paymentType.toUpperCase(),
    totalAmount: `₱${s.totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
  }));
  
  autoTable(doc, {
    startY: finalStartY,
    head: [columns.map(col => col.header)],
    body: tableData.map(row => columns.map(col => row[col.dataKey as keyof typeof row])),
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [59, 130, 246], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { top: 10, left: 14, right: 14 },
  });
  
  const fileName = `sales-history_${new Date().toISOString().split('T')[0]}.pdf`;
  doc.save(fileName);
};

export const exportSalesHistoryToExcel = (data: SalesHistoryExportData) => {
  const wb = XLSX.utils.book_new();
  
  const headerRows = [
    ['POS Sales History'],
    [`Period: ${data.startDate || 'All Time'} to ${data.endDate || 'Present'}`],
    [data.cashierName ? `Cashier: ${data.cashierName}` : 'All Cashiers'],
    [`Generated: ${new Date().toLocaleString()}`],
    [],
    ['Date & Time', 'Sale ID', 'Cashier', 'Items', 'Payment Type', 'Total Amount', 'Cash Received', 'Change Given']
  ];
  
  const rows = data.sales.map(s => [
    new Date(s.saleDate).toLocaleString(),
    s.id,
    s.cashierName,
    s.items?.map(item => `${item.productName}${item.genericName ? ` (${item.genericName})` : ''} x${item.quantity}`).join('; ') || '',
    s.paymentType.toUpperCase(),
    s.totalAmount,
    s.cashReceived,
    s.changeGiven
  ]);
  
  const ws = XLSX.utils.aoa_to_sheet([...headerRows, ...rows]);
  ws['!cols'] = [
    { wch: 22 }, // Date
    { wch: 15 }, // ID
    { wch: 20 }, // Cashier
    { wch: 40 }, // Items
    { wch: 12 }, // Type
    { wch: 15 }, // Amount
    { wch: 15 }, // Cash
    { wch: 15 }, // Change
  ];
  
  XLSX.utils.book_append_sheet(wb, ws, 'Sales History');
  XLSX.writeFile(wb, `sales-history_${new Date().toISOString().split('T')[0]}.xlsx`);
};

export const exportSalesHistoryToCSV = (data: SalesHistoryExportData) => {
  let csv = 'POS Sales History\n';
  csv += `Generated,${new Date().toLocaleString()}\n`;
  if (data.generatedByName) {
    csv += `By,"${data.generatedByName} (${data.generatedByEmail || ''})"\n`;
  }
  csv += `Period,${data.startDate || 'All Time'} to ${data.endDate || 'Present'}\n`;
  
  csv += 'Date,Sale ID,Cashier,Items,Payment Type,Total Amount\n';
  data.sales.forEach(s => {
    const itemsStr = s.items?.map(item => `${item.productName} (x${item.quantity})`).join('|') || '';
    csv += `"${new Date(s.saleDate).toLocaleString()}","${s.id}","${s.cashierName}","${itemsStr}","${s.paymentType.toUpperCase()}",${s.totalAmount}\n`;
  });
  
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `sales-history_${new Date().toISOString().split('T')[0]}.csv`);
  link.click();
};
