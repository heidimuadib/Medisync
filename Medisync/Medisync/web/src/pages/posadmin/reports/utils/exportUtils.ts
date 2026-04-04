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
  status: string; // COMPLETED, VOIDED, etc.
  cashierId: string;
  cashierName: string;
  cashierEmail: string;
  items?: Array<{
    productName: string;
    genericName?: string;
    productCode?: string;
    batchNo?: string;
    category?: string;
    quantity: number;
    sellPrice: number;
    costPrice?: number;
  }>;
}

interface SalesHistoryExportData {
  sales: SaleRecord[];
  startDate?: string;
  endDate?: string;
  cashierName?: string;
  generatedByName?: string;
  generatedByEmail?: string;
  generatedByRole?: string;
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
  selectedCashierName?: string;
  generatedByName?: string;
  generatedByEmail?: string;
  generatedByRole?: string;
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
    doc.text(`Staff: ${data.generatedByName} (${data.generatedByRole || ''})`, 14, data.startDate || data.endDate ? 40 : 34);
  }
  
  // Add summary section
  let startY = 48; // Adjusted start position
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Summary', 14, startY);
  
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  startY += 6;
  doc.text(`Total Sales: PHP ${data.summaryStats.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 14, startY);
  
  if (data.isAdmin) {
    startY += 5;
    doc.text(`Gross Profit: PHP ${data.summaryStats.totalProfit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 14, startY);
    startY += 5;
    doc.text(`Overall Margin: ${data.summaryStats.profitMargin.toFixed(1)}%`, 14, startY);
  }
  
  startY += 5;
  doc.text(`Total Transactions: ${data.summaryStats.totalTransactions.toLocaleString()}`, 14, startY);
  startY += 5;
  doc.text(`Items Sold: ${data.summaryStats.totalQuantity.toLocaleString()}`, 14, startY);
  startY += 5;
  doc.text(`Average Ticket: PHP ${data.summaryStats.avgTicket.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 14, startY);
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
  const timestamp = new Date().toLocaleString('en-US', { hour12: false }).replace(/\//g, '-').replace(',', '');
  
  // 1. Meta comments
  let csv = `# POS Sales Summary Report\n`;
  csv += `# Period: ${data.startDate || 'All'} to ${data.endDate || 'Present'}\n`;
  csv += `# Generated: ${timestamp}\n`;
  if (data.generatedByName) {
    csv += `# Generated By: ${data.generatedByName} (${data.generatedByRole || 'STAFF'})\n`;
  }
  csv += `\n`;

  // 2. Summary Section
  csv += `# --- SUMMARY OVERVIEW ---\n`;
  csv += `stat_name,value\n`;
  csv += `total_sales,${data.summaryStats.totalRevenue.toFixed(2)}\n`;
  if (data.isAdmin) {
    csv += `gross_profit,${data.summaryStats.totalProfit.toFixed(2)}\n`;
    csv += `gross_margin_percent,${data.summaryStats.profitMargin.toFixed(1)}\n`;
  }
  csv += `total_transactions,${data.summaryStats.totalTransactions}\n`;
  csv += `total_items_sold,${data.summaryStats.totalQuantity}\n`;
  csv += `average_ticket,${data.summaryStats.avgTicket.toFixed(2)}\n\n`;

  // 3. Products Section
  csv += `# --- TOP PRODUCTS BY REVENUE ---\n`;
  let productHeader = 'product_name,generic_name,category,times_sold,quantity,revenue_amount';
  if (data.isAdmin) productHeader += ',profit_amount';
  productHeader += ',avg_price\n';
  csv += productHeader;
  
  data.products.forEach(p => {
    let row = `"${p.productName.replace(/"/g, '""')}","${(p.genericName || 'N/A').replace(/"/g, '""')}","${p.category}",${p.timesSold},${p.totalQuantity},${p.totalRevenue.toFixed(2)}`;
    if (data.isAdmin) row += `,${p.totalProfit.toFixed(2)}`;
    row += `,${p.avgSellPrice.toFixed(2)}\n`;
    csv += row;
  });
  
  // 4. Time Period Section
  if (data.timePeriods.length > 0) {
    const isSingleStaff = !data.isAdmin || (data.selectedCashierName && data.selectedCashierName !== 'All Cashiers');
    const cashierCol = isSingleStaff ? 'cashier_name' : 'cashier_count';
    
    csv += `\n# --- SALES TRENDS (${(data.timePeriod || 'daily').toUpperCase()}) ---\n`;
    csv += `period_label,transaction_count,revenue_amount,avg_ticket,${cashierCol}\n`;
    
    data.timePeriods.forEach(p => {
      const cashierVal = isSingleStaff 
        ? `"${data.selectedCashierName || data.generatedByName || 'System'}"` 
        : p.cashierCount;
        
      csv += `"${p.periodLabel}",${p.transactionCount},${p.totalRevenue.toFixed(2)},${p.avgTransactionValue.toFixed(2)},${cashierVal}\n`;
    });
  }
  
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  const dateStr = new Date().toISOString().split('T')[0];
  link.setAttribute('download', `pos-analytics-report_${dateStr}.csv`);
  link.click();
  URL.revokeObjectURL(url);
};

export const exportSalesHistoryToPDF = (data: SalesHistoryExportData) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.width;

  // Calculate Summary Stats
  const totalSales = data.sales.reduce((sum, s) => sum + s.totalAmount, 0);
  const totalTransactions = data.sales.length;
  const totalItemsSold = data.sales.reduce((sum, s) => {
    return sum + (s.items?.reduce((iSum, item) => iSum + item.quantity, 0) || 0);
  }, 0);
  const avgTicket = totalTransactions > 0 ? totalSales / totalTransactions : 0;

  // Header & Title
  doc.setFillColor(30, 41, 59); // Slate-800
  doc.rect(14, 15, pageWidth - 28, 12, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('POS SALES HISTORY REPORT', pageWidth / 2, 23, { align: 'center' });

  // Meta Section (Staff Info)
  doc.setTextColor(50, 50, 50);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('REPORT DETAILS', 14, 38);
  
  doc.setFont('helvetica', 'normal');
  const periodText = data.startDate && data.endDate ? `${data.startDate} – ${data.endDate}` : 'All Time';
  doc.text(`Period: ${periodText}`, 14, 44);
  doc.text(`Generated: ${new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}`, 14, 49);
  if (data.generatedByName) {
    doc.text(`Staff: ${data.generatedByName} (${data.generatedByRole || 'User'})`, 14, 54);
  }

  // Summary Shaded Block
  doc.setFillColor(248, 250, 252); // Slate-50 background
  doc.roundedRect(14, 62, pageWidth - 28, 28, 2, 2, 'F');
  
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('SUMMARY OVERVIEW', 20, 70);
  
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Total Sales:`, 20, 78);
  doc.setFont('helvetica', 'bold');
  doc.text(`PHP ${totalSales.toLocaleString(undefined, { minimumFractionDigits: 2 })}`, 55, 78);
  
  doc.setFont('helvetica', 'normal');
  doc.text(`Transactions:`, 20, 84);
  doc.setFont('helvetica', 'bold');
  doc.text(`${totalTransactions}`, 55, 84);

  doc.setFont('helvetica', 'normal');
  doc.text(`Items Sold:`, 110, 78);
  doc.setFont('helvetica', 'bold');
  doc.text(`${totalItemsSold}`, 140, 78);
  
  doc.setFont('helvetica', 'normal');
  doc.text(`Avg Ticket:`, 110, 84);
  doc.setFont('helvetica', 'bold');
  doc.text(`PHP ${avgTicket.toLocaleString(undefined, { minimumFractionDigits: 2 })}`, 140, 84);

  // Transactions Table
  doc.setTextColor(50, 50, 50);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('TRANSACTION LOG', 14, 102);

  const columns = [
    { header: 'DATE & TIME', dataKey: 'saleDate' },
    { header: 'ID', dataKey: 'id' },
    { header: 'CASHIER', dataKey: 'cashierName' },
    { header: 'ITEMS SOLD', dataKey: 'items' },
    { header: 'PAYMENT', dataKey: 'paymentType' },
    { header: 'AMOUNT', dataKey: 'totalAmount' },
  ];

  const tableData = data.sales.map(s => ({
    saleDate: new Date(s.saleDate).toLocaleString('en-US', { month: 'short', day: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }),
    id: s.id.substring(0, 8),
    cashierName: s.cashierName,
    items: s.items?.map(item => `${item.productName} (x${item.quantity})`).join(', ') || 'N/A',
    paymentType: s.paymentType.toUpperCase(),
    totalAmount: `PHP ${s.totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
  }));

  autoTable(doc, {
    startY: 106,
    head: [columns.map(col => col.header)],
    body: tableData.map(row => columns.map(col => row[col.dataKey as keyof typeof row])),
    styles: { fontSize: 7.5, cellPadding: 2.5, font: 'helvetica' },
    headStyles: { fillColor: [51, 65, 85], fontStyle: 'bold', textColor: 255 }, // Slate-700
    alternateRowStyles: { fillColor: [249, 250, 251] },
    columnStyles: {
      id: { cellWidth: 15 },
      totalAmount: { halign: 'right', fontStyle: 'bold' },
      items: { cellWidth: 'auto' }
    },
    margin: { top: 10, left: 14, right: 14 },
  });

  const fileName = `pos-sales-history_${new Date().toISOString().split('T')[0]}.pdf`;
  doc.save(fileName);
};

export const exportSalesHistoryToExcel = (data: SalesHistoryExportData) => {
  const wb = XLSX.utils.book_new();
  
  const headerRows = [
    ['POS Sales History & Audit Report'],
    [`Period: ${data.startDate || 'All Time'} to ${data.endDate || 'Present'}`],
    [data.cashierName ? `Cashier: ${data.cashierName}` : 'All Cashiers'],
    [`Generated: ${new Date().toLocaleString()}`],
    [],
    [
      'Date & Time', 
      'Sale ID', 
      'Cashier', 
      'Batch No', 
      'Product', 
      'Qty', 
      'Sell Price', 
      'Cost Price', 
      'Line Total', 
      'Line Profit',
      'Sale Total', 
      'Cash Received', 
      'Change Given', 
      'Payment Type', 
      'Status'
    ]
  ];
  
  const rows: any[] = [];
  data.sales.forEach(s => {
    if (s.items && s.items.length > 0) {
      s.items.forEach(item => {
        const lineTotal = item.quantity * item.sellPrice;
        const lineProfit = (item.sellPrice - (item.costPrice || 0)) * item.quantity;
        
        rows.push([
          new Date(s.saleDate).toLocaleString(),
          s.id,
          s.cashierName,
          item.batchNo || 'N/A',
          item.productName,
          item.quantity,
          item.sellPrice,
          item.costPrice || 0,
          lineTotal,
          lineProfit,
          s.totalAmount,
          s.cashReceived,
          s.changeGiven,
          s.paymentType.toUpperCase(),
          s.status || 'COMPLETED'
        ]);
      });
    } else {
      rows.push([
        new Date(s.saleDate).toLocaleString(),
        s.id,
        s.cashierName,
        'N/A',
        'No Items',
        0,
        0,
        0,
        s.totalAmount,
        0,
        s.totalAmount,
        s.cashReceived,
        s.changeGiven,
        s.paymentType.toUpperCase(),
        s.status || 'COMPLETED'
      ]);
    }
  });
  
  const ws = XLSX.utils.aoa_to_sheet([...headerRows, ...rows]);
  ws['!cols'] = [
    { wch: 22 }, // Date
    { wch: 15 }, // ID
    { wch: 20 }, // Cashier
    { wch: 15 }, // Batch
    { wch: 30 }, // Product
    { wch: 8 },  // Qty
    { wch: 12 }, // Sell
    { wch: 12 }, // Cost
    { wch: 12 }, // Line Total
    { wch: 12 }, // Profit
    { wch: 12 }, // Sale Total
    { wch: 12 }, // Cash
    { wch: 12 }, // Change
    { wch: 12 }, // Type
    { wch: 12 }, // Status
  ];
  
  XLSX.utils.book_append_sheet(wb, ws, 'Sales History');
  XLSX.writeFile(wb, `pos-audit-sales_${new Date().toISOString().split('T')[0]}.xlsx`);
};

export const exportSalesHistoryToCSV = (data: SalesHistoryExportData) => {
  const timestamp = new Date().toLocaleString('en-US', { hour12: false }).replace(/\//g, '-').replace(',', '');
  
  // 1. Meta comments (Analytics top header)
  let csv = `# POS Sales History & Audit Report\n`;
  csv += `# Period: ${data.startDate || 'All Time'} to ${data.endDate || 'Present'}\n`;
  csv += `# Generated: ${timestamp}\n`;
  if (data.generatedByName) {
    csv += `# Staff: ${data.generatedByName} (${data.generatedByRole || 'STAFF'})\n`;
  }
  csv += `\n`;

  // 2. Comprehensive Header (Sale + Item joined)
  csv += 'date_time,sale_id,cashier,product_id,product_name,category,batch_no,quantity,sell_price,cost_price,item_subtotal,item_profit,sale_total,cash_received,change_given,payment_type,status\n';
  
  // 3. Itemized Rows (One per product)
  data.sales.forEach(sale => {
    const isoDate = new Date(sale.saleDate).toISOString().slice(0, 19).replace('T', ' ');
    const cashierName = (sale.cashierName || 'System').replace(/,/g, '');
    const payment = (sale.paymentType || 'CASH').toUpperCase();
    const status = (sale.status || 'COMPLETED').toUpperCase();
    const sTotal = sale.totalAmount.toFixed(2);
    const sCash = (sale.cashReceived || 0).toFixed(2);
    const sChange = (sale.changeGiven || 0).toFixed(2);

    if (sale.items && sale.items.length > 0) {
      sale.items.forEach(item => {
        const prodId = (item.productCode || 'N/A').replace(/,/g, '');
        const prodName = (item.productName || 'Unknown').replace(/,/g, '');
        const category = (item.category || 'OTC').replace(/,/g, '');
        const batch = (item.batchNo || 'N/A').replace(/,/g, '');
        const qty = item.quantity || 0;
        const sPrice = item.sellPrice || 0;
        const cPrice = item.costPrice || 0;
        const iSubtotal = (qty * sPrice).toFixed(2);
        const iProfit = ((sPrice - cPrice) * qty).toFixed(2);

        csv += `${isoDate},${sale.id},${cashierName},${prodId},${prodName},${category},${batch},${qty},${sPrice.toFixed(2)},${cPrice.toFixed(2)},${iSubtotal},${iProfit},${sTotal},${sCash},${sChange},${payment},${status}\n`;
      });
    } else {
      // Fallback
      csv += `${isoDate},${sale.id},${cashierName},N/A,No Items Record,N/A,N/A,0,0.00,0.00,0.00,0.00,${sTotal},${sCash},${sChange},${payment},${status}\n`;
    }
  });
  
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  const dateStr = new Date().toISOString().split('T')[0];
  link.setAttribute('download', `pos-audit-sales_${dateStr}.csv`);
  link.click();
  URL.revokeObjectURL(url);
};
