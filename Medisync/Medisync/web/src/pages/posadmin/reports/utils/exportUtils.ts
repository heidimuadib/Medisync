import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

interface ProductReport {
  productId: string;
  productName: string;
  genericName: string;
  category: string;
  subcategory: string;
  timesSold: number;
  totalQuantity: number;
  totalRevenue: number;
  avgSellPrice: number;
  minSellPrice: number;
  maxSellPrice: number;
}

interface TimePeriodReport {
  periodStart: string;
  periodLabel: string;
  transactionCount: number;
  totalRevenue: number;
  avgTransactionValue: number;
  cashierCount: number;
}

interface SummaryStats {
  totalRevenue: number;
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
  
  // Add generation date
  doc.setFontSize(9);
  doc.text(`Generated: ${new Date().toLocaleString()}`, 14, data.startDate || data.endDate ? 34 : 28);
  
  // Add summary section
  let startY = data.startDate || data.endDate ? 42 : 36;
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Summary', 14, startY);
  
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  startY += 6;
  doc.text(`Total Sales: ₱${data.summaryStats.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 14, startY);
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
  
  const productData = data.products.map(p => ({
    productName: p.productName,
    category: p.category,
    timesSold: p.timesSold,
    totalQuantity: p.totalQuantity,
    totalRevenue: `₱${p.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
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
  headerRows.push([`Total Transactions: ${data.summaryStats.totalTransactions.toLocaleString()}`]);
  headerRows.push([`Items Sold: ${data.summaryStats.totalQuantity.toLocaleString()}`]);
  headerRows.push([`Average Ticket: ₱${data.summaryStats.avgTicket.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`]);
  headerRows.push([]);
  
  // Add products section
  headerRows.push(['Top Products by Revenue']);
  headerRows.push(['Product', 'Generic Name', 'Category', 'Times Sold', 'Quantity', 'Revenue', 'Avg Price']);
  
  const productRows = data.products.map(p => [
    p.productName,
    p.genericName || '',
    p.category,
    p.timesSold,
    p.totalQuantity,
    p.totalRevenue,
    p.avgSellPrice,
  ]);
  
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
  csv += `Period: ${data.startDate || 'All'} to ${data.endDate || 'All'}\n\n`;
  
  csv += 'Summary\n';
  csv += `Total Sales,₱${data.summaryStats.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\n`;
  csv += `Total Transactions,${data.summaryStats.totalTransactions.toLocaleString()}\n`;
  csv += `Items Sold,${data.summaryStats.totalQuantity.toLocaleString()}\n`;
  csv += `Average Ticket,₱${data.summaryStats.avgTicket.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\n\n`;
  
  csv += 'Top Products by Revenue\n';
  csv += 'Product,Generic Name,Category,Times Sold,Quantity,Revenue,Avg Price\n';
  data.products.forEach(p => {
    csv += `"${p.productName}","${p.genericName || ''}","${p.category}",${p.timesSold},${p.totalQuantity},${p.totalRevenue.toFixed(2)},${p.avgSellPrice.toFixed(2)}\n`;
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
