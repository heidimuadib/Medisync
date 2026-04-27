import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { ReportType } from '../brain/useReports';
import { formatPHP } from '../../../src/services/currencyUtils';

/**
 * Helper for PDF currency formatting since standard PDF fonts 
 * (like Helvetica) don't support the Philippine Peso symbol (₱).
 */
const formatPDFCurrency = (amount: number | string | undefined | null): string => {
  const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (numericAmount === undefined || numericAmount === null || isNaN(numericAmount)) {
    return 'PHP 0.00';
  }
  return `PHP ${numericAmount.toLocaleString('en-PH', { 
    minimumFractionDigits: 2, 
    maximumFractionDigits: 2 
  })}`;
};

interface ExportData {
  reportType: ReportType;
  data: any[];
  dateFrom?: string;
  dateTo?: string;
  kpiData?: any;
}

export interface OperationalReportExportData {
  stats: {
    total_products: number;
    low_stock_count: number;
    stockout_count: number;
    expired_count: number;
    expiring_30_days: number;
    expiring_60_days: number;
  };
  low_stock: any[];
  expiring: any[];
  activity: any[];
  top_moving: any[];
  dateFrom: string;
  dateTo: string;
}

const getReportTitle = (reportType: ReportType): string => {
  const titles: Record<ReportType, string> = {
    inventoryValue: 'Inventory Value Report',
    stockouts: 'Low Stock & Stockouts Report',
    expiry: 'Expiry & Shelf-Life Report',
    fastSlowMovers: 'Fast/Slow Movers Report',
    supplierPerformance: 'Supplier Performance Report',
    inventoryTurnover: 'Inventory Turnover Report',
  };
  return titles[reportType];
};

const getColumnsForReport = (reportType: ReportType) => {
  switch (reportType) {
    case 'inventoryValue':
      return [
        { header: 'Product', dataKey: 'product' },
        { header: 'Category', dataKey: 'category' },
        { header: 'Current Stock', dataKey: 'current_stock' },
        { header: 'Unit Cost', dataKey: 'unit_cost' },
        { header: 'Total Value', dataKey: 'total_value' },
        { header: 'Supplier', dataKey: 'supplier' },
      ];
    
    case 'stockouts':
      return [
        { header: 'Product', dataKey: 'product' },
        { header: 'Category', dataKey: 'category' },
        { header: 'Current Stock', dataKey: 'current_stock' },
        { header: 'Reorder Point', dataKey: 'reorder_point' },
        { header: 'Impact', dataKey: 'impact' },
        { header: 'Supplier', dataKey: 'supplier' },
      ];
    
    case 'expiry':
      return [
        { header: 'Product', dataKey: 'product' },
        { header: 'Category', dataKey: 'category' },
        { header: 'Expiry Date', dataKey: 'expiry_date' },
        { header: 'Days to Expiry', dataKey: 'days_to_expiry' },
        { header: 'Current Stock', dataKey: 'current_stock' },
        { header: 'Risk', dataKey: 'risk' },
        { header: 'Supplier', dataKey: 'supplier' },
      ];
    
    case 'fastSlowMovers':
      return [
        { header: 'Product', dataKey: 'product' },
        { header: 'Category', dataKey: 'category' },
        { header: 'Sales Count', dataKey: 'sales_count' },
        { header: 'Revenue', dataKey: 'revenue' },
        { header: 'Rank', dataKey: 'rank' },
        { header: 'Velocity', dataKey: 'velocity' },
        { header: 'Contribution %', dataKey: 'contribution' },
        { header: 'Supplier', dataKey: 'supplier' },
      ];
    
    case 'supplierPerformance':
      return [
        { header: 'Supplier', dataKey: 'supplier' },
        { header: 'On-Time Delivery %', dataKey: 'onTimeDelivery' },
        { header: 'Avg Lead Time (days)', dataKey: 'avgLeadTime' },
        { header: 'Rating', dataKey: 'rating' },
        { header: 'Total Orders', dataKey: 'total_orders' },
        { header: 'Defective Rate %', dataKey: 'defectiveRate' },
        { header: 'Cost Trend', dataKey: 'costTrend' },
        { header: 'Total Spent', dataKey: 'total_spent' },
      ];
    
    case 'inventoryTurnover':
      return [
        { header: 'Product', dataKey: 'product' },
        { header: 'Category', dataKey: 'category' },
        { header: 'Turnover Ratio', dataKey: 'turnoverRatio' },
        { header: 'Avg Inventory', dataKey: 'avg_inventory' },
        { header: 'COGS', dataKey: 'cost_of_goods_sold' },
        { header: 'Efficiency', dataKey: 'efficiency' },
        { header: 'Carrying Cost', dataKey: 'carryingCost' },
        { header: 'Supplier', dataKey: 'supplier' },
      ];
    
    default:
      return [];
  }
};

export const exportToPDF = ({ reportType, data, dateFrom, dateTo, kpiData }: ExportData) => {
  const doc = new jsPDF();
  const title = getReportTitle(reportType);
  
  // Add title
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 14, 20);
  
  // Add date range if provided
  if (dateFrom || dateTo) {
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    const dateRange = `Period: ${dateFrom || 'N/A'} to ${dateTo || 'N/A'}`;
    doc.text(dateRange, 14, 28);
  }
  
  // Add generation date
  doc.setFontSize(9);
  doc.text(`Generated: ${new Date().toLocaleString()}`, 14, dateFrom || dateTo ? 34 : 28);
  
  // Add KPI summary if provided
  let startY = dateFrom || dateTo ? 42 : 36;
  if (kpiData) {
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('Summary', 14, startY);
    
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    startY += 6;
    doc.text(`Total Products: ${kpiData.totalProducts}`, 14, startY);
    startY += 5;
    if (kpiData.totalStockValue !== undefined) {
      doc.text(`Total Stock Value: ${formatPDFCurrency(kpiData.totalStockValue)}`, 14, startY);
      startY += 5;
    }
    doc.text(`Low Stock Items: ${kpiData.lowStockItems}`, 14, startY);
    startY += 5;
    doc.text(`Out of Stock Items: ${kpiData.outOfStockItems}`, 14, startY);
    startY += 8;
  }
  
  // Format data for table
  const columns = getColumnsForReport(reportType);
  const tableData = data.map(row => {
    const formattedRow: any = {};
    columns.forEach(col => {
      let value = row[col.dataKey];
      
      // Format currency values
      if (col.dataKey.includes('cost') || col.dataKey.includes('value') || 
          col.dataKey.includes('revenue') || col.dataKey.includes('spent') || 
          col.dataKey.includes('Loss')) {
        value = formatPDFCurrency(value || 0);
      }
      
      // Format dates
      if (col.dataKey.includes('date') || col.dataKey.includes('Date')) {
        value = value ? new Date(value).toLocaleDateString() : 'N/A';
      }
      
      formattedRow[col.dataKey] = value || 'N/A';
    });
    return formattedRow;
  });
  
  // Add table
  autoTable(doc, {
    startY: startY,
    head: [columns.map(col => col.header)],
    body: tableData.map(row => columns.map(col => row[col.dataKey])),
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [59, 130, 246], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    margin: { top: 10, left: 14, right: 14 },
  });
  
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
  const fileName = `${reportType}_report_${new Date().toISOString().split('T')[0]}.pdf`;
  doc.save(fileName);
};

export const exportToExcel = ({ reportType, data, dateFrom, dateTo, kpiData }: ExportData) => {
  const title = getReportTitle(reportType);
  const columns = getColumnsForReport(reportType);
  
  // Create workbook
  const wb = XLSX.utils.book_new();
  
  // Prepare header rows
  const headerRows: any[][] = [
    [title],
    [],
  ];
  
  if (dateFrom || dateTo) {
    headerRows.push([`Period: ${dateFrom || 'N/A'} to ${dateTo || 'N/A'}`]);
  }
  
  headerRows.push([`Generated: ${new Date().toLocaleString()}`]);
  headerRows.push([]);
  
  // Add KPI summary if provided
  if (kpiData) {
    headerRows.push(['Summary']);
    headerRows.push([`Total Products: ${kpiData.totalProducts}`]);
    if (kpiData.totalStockValue !== undefined) {
      headerRows.push([`Total Stock Value: ${formatPHP(kpiData.totalStockValue)}`]);
    }
    headerRows.push([`Low Stock Items: ${kpiData.lowStockItems}`]);
    headerRows.push([`Out of Stock Items: ${kpiData.outOfStockItems}`]);
    headerRows.push([]);
  }
  
  // Add column headers
  headerRows.push(columns.map(col => col.header));
  
  // Format data rows
  const dataRows = data.map(row => {
    return columns.map(col => {
      let value = row[col.dataKey];
      
      // Format currency values
      if (col.dataKey.includes('cost') || col.dataKey.includes('value') || 
          col.dataKey.includes('revenue') || col.dataKey.includes('spent') || 
          col.dataKey.includes('Loss')) {
        return value ? parseFloat(value) : 0;
      }
      
      // Format dates
      if (col.dataKey.includes('date') || col.dataKey.includes('Date')) {
        return value ? new Date(value).toLocaleDateString() : 'N/A';
      }
      
      return value || 'N/A';
    });
  });
  
  // Combine all rows
  const allRows = [...headerRows, ...dataRows];
  
  // Create worksheet
  const ws = XLSX.utils.aoa_to_sheet(allRows);
  
  // Set column widths
  const colWidths = columns.map(() => ({ wch: 15 }));
  ws['!cols'] = colWidths;
  
  // Style the title row (bold and larger)
  if (ws['A1']) {
    ws['A1'].s = {
      font: { bold: true, sz: 16 },
      alignment: { horizontal: 'left' }
    };
  }
  
  // Add worksheet to workbook
  XLSX.utils.book_append_sheet(wb, ws, 'Report');
  
  // Save the file
  const fileName = `${reportType}_report_${new Date().toISOString().split('T')[0]}.xlsx`;
  XLSX.writeFile(wb, fileName);
};

export const exportToCSV = ({ reportType, data }: ExportData) => {
  const columns = getColumnsForReport(reportType);
  
  // Create CSV content
  const headers = columns.map(col => col.header).join(',');
  const rows = data.map(row => {
    return columns.map(col => {
      let value = row[col.dataKey];
      
      // Format currency values
      if (col.dataKey.includes('cost') || col.dataKey.includes('value') || 
          col.dataKey.includes('revenue') || col.dataKey.includes('spent') || 
          col.dataKey.includes('Loss')) {
        value = value ? parseFloat(value) : 0;
      }
      
      // Format dates
      if (col.dataKey.includes('date') || col.dataKey.includes('Date')) {
        value = value ? new Date(value).toLocaleDateString() : 'N/A';
      }
      
      // Escape commas and quotes
      const stringValue = String(value || 'N/A');
      if (stringValue.includes(',') || stringValue.includes('"')) {
        return `"${stringValue.replace(/"/g, '""')}"`;
      }
      return stringValue;
    }).join(',');
  });
  
  const csvContent = [headers, ...rows].join('\n');
  
  // Create blob and download
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', `${reportType}_report_${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const exportOperationalReportToPDF = (data: OperationalReportExportData) => {
  const doc = new jsPDF();
  
  // Formatters
  const formatDate = (dateStr: string) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatDateTime = (date: Date) => {
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const cleanCategory = (text: string) => {
    if (!text) return 'N/A';
    if (text.toLowerCase().includes('prescription') || text.toLowerCase().includes('(rx)')) return 'Rx';
    if (text.toLowerCase().includes('otc') || text.toLowerCase().includes('over-the-counter')) return 'OTC';
    return text;
  };

  // 1. Header Section
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59); // slate-800
  doc.text('GSY Pharma - Operational Inventory Report', 14, 22);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105); // slate-600
  doc.text(`Period: ${formatDate(data.dateFrom)} to ${formatDate(data.dateTo)}`, 14, 30);
  doc.text(`Generated: ${formatDateTime(new Date())}`, 14, 35);

  doc.setDrawColor(226, 232, 240); // slate-200
  doc.line(14, 40, 196, 40);

  // 2. Summary Section (Snapshot)
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('CURRENT STATUS SNAPSHOT', 14, 52);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  const stats = [
    { label: 'Total Products', value: data.stats.total_products },
    { label: 'Low Stock', value: data.stats.low_stock_count },
    { label: 'Out of Stock', value: data.stats.stockout_count },
    { label: 'Expiring (30 days)', value: data.stats.expiring_30_days },
    { label: 'Expiring (60 days)', value: data.stats.expiring_60_days },
    { label: 'Expired', value: data.stats.expired_count }
  ];

  let currentY = 62;
  stats.forEach((s, i) => {
    const xPos = 14 + (i % 2) * 90;
    doc.setFont('helvetica', 'bold');
    doc.text(`${s.label}:`, xPos, currentY);
    doc.setFont('helvetica', 'normal');
    doc.text(`${s.value}`, xPos + 40, currentY);
    if (i % 2 === 1) currentY += 7;
  });

  currentY += 10;

  // 3. LOW / OUT OF STOCK Section
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('LOW / OUT OF STOCK ITEMS', 14, currentY);

  autoTable(doc, {
    startY: currentY + 4,
    head: [['Product Name', 'Category', 'Stock', 'Reorder', 'Status']],
    body: data.low_stock && data.low_stock.length > 0 
      ? data.low_stock.map(item => [
          item.brand_name,
          cleanCategory(item.category),
          item.stock,
          item.reorder_point,
          item.status
        ])
      : [['No low or out-of-stock items found.', '', '', '', '']],
    theme: 'grid',
    headStyles: { fillColor: [245, 158, 11], textColor: 255 },
    styles: { fontSize: 8, cellPadding: 3 },
    columnStyles: {
      0: { cellWidth: 70 },
      1: { cellWidth: 30 },
      2: { cellWidth: 20, halign: 'right' },
      3: { cellWidth: 25, halign: 'right' },
      4: { cellWidth: 35, halign: 'center' }
    }
  });

  currentY = (doc as any).lastAutoTable.finalY + 15;

  // 4. EXPIRING Section
  if (currentY > 230) { doc.addPage(); currentY = 20; }
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('EXPIRING MEDICINES', 14, currentY);

  autoTable(doc, {
    startY: currentY + 4,
    head: [['Product Name', 'Expiry Date', 'Days Left', 'Risk Level']],
    body: data.expiring && data.expiring.length > 0
      ? data.expiring.map(item => [
          item.brand_name,
          formatDate(item.expiry_date),
          item.days_to_expiry,
          item.risk_level
        ])
      : [['No items expiring within the next 90 days.', '', '', '']],
    theme: 'grid',
    headStyles: { fillColor: [239, 68, 68], textColor: 255 },
    styles: { fontSize: 8, cellPadding: 3 },
    columnStyles: {
      0: { cellWidth: 80 },
      1: { cellWidth: 40 },
      2: { cellWidth: 30, halign: 'right' },
      3: { cellWidth: 30, halign: 'center' }
    }
  });

  currentY = (doc as any).lastAutoTable.finalY + 15;

  // 5. RECENT ACTIVITY Section
  if (currentY > 230) { doc.addPage(); currentY = 20; }
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('RECENT STOCK ACTIVITY', 14, currentY);

  autoTable(doc, {
    startY: currentY + 4,
    head: [['Date', 'Product / Reference', 'Type', 'Qty', 'Supplier']],
    body: data.activity && data.activity.length > 0
      ? data.activity.map(item => [
          formatDate(item.date),
          item.activity,
          item.type,
          item.quantity,
          item.supplier || 'N/A'
        ])
      : [['No stock activity recorded for this period.', '', '', '', '']],
    theme: 'grid',
    headStyles: { fillColor: [59, 130, 246], textColor: 255 },
    styles: { fontSize: 8, cellPadding: 3 },
    columnStyles: {
      0: { cellWidth: 30 },
      1: { cellWidth: 70 },
      2: { cellWidth: 25, halign: 'center' },
      3: { cellWidth: 20, halign: 'right' },
      4: { cellWidth: 35 }
    }
  });

  // Footer
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184); // slate-400
    doc.text(`Page ${i} of ${pageCount}`, doc.internal.pageSize.width / 2, doc.internal.pageSize.height - 10, { align: 'center' });
    doc.text('GSY Pharma Inventory System | Strictly Confidential', 14, doc.internal.pageSize.height - 10);
  }

  doc.save(`Operational_Report_${new Date().toISOString().split('T')[0]}.pdf`);
};

export const exportAdminMISReportToPDF = (data: any, dateFrom: string, dateTo: string) => {
  const doc = new jsPDF();
  
  // Header
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('GSY Pharma - Inventory Executive MIS', 14, 22);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(`Period: ${dateFrom} to ${dateTo}`, 14, 30);
  doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 35);

  doc.setDrawColor(226, 232, 240);
  doc.line(14, 40, 196, 40);

  // 1. Financial Valuation
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('FINANCIAL VALUATION', 14, 52);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  const potentialProfit = data.stats.total_retail_value - data.stats.total_cost_value;
  doc.text(`Cost Value: ${formatPDFCurrency(data.stats.total_cost_value)}`, 14, 60);
  doc.text(`Retail Value: ${formatPDFCurrency(data.stats.total_retail_value)}`, 14, 66);
  doc.text(`Potential Profit: ${formatPDFCurrency(potentialProfit)}`, 14, 72);

  // 2. Stock Movement
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('NET STOCK MOVEMENT', 14, 85);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Units Received: +${data.movement.stock_in}`, 14, 93);
  doc.text(`Units Sold: -${data.movement.stock_out}`, 14, 99);
  doc.text(`Net Movement: ${data.movement.stock_in - data.movement.stock_out}`, 14, 105);

  // 3. Strategic Trends (Table format for PDF)
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Strategic Insights', 14, 120);

  autoTable(doc, {
    startY: 125,
    head: [['Strategic Metric', 'Details']],
    body: [
      ['Fast-Moving Products', data.top_moving.map((p: any) => p.brand_name).join(', ')],
      ['Dead Stock Items', data.dead_stock.length > 0 ? data.dead_stock.map((p: any) => p.brand_name).join(', ') : 'None detected'],
      ['Category Mix', data.categories.map((c: any) => `${c.category} (${c.count})`).join(', ')],
    ],
    theme: 'striped',
    styles: { fontSize: 8 },
  });

  // 4. Detailed Risk Tables
  let y = (doc as any).lastAutoTable.finalY + 15;
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Risk Alerts (Low Stock & Expiry)', 14, y);

  autoTable(doc, {
    startY: y + 4,
    head: [['Product', 'Issue Type', 'Stock/Qty', 'Risk level']],
    body: [
      ...data.low_stock.map((item: any) => [item.brand_name, 'LOW STOCK', item.stock, 'HIGH']),
      ...data.expiring.map((item: any) => [item.brand_name, 'EXPIRING', item.quantity, 'CRITICAL'])
    ].slice(0, 15), // keep it clean
    theme: 'grid',
    styles: { fontSize: 8 },
  });

  // Footer - Page numbers
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(`Page ${i} of ${pageCount}`, doc.internal.pageSize.width / 2, doc.internal.pageSize.height - 10, { align: 'center' });
    doc.text('Strictly Confidential - GSY Pharma MIS', 14, doc.internal.pageSize.height - 10);
  }

  doc.save(`Admin_MIS_Report_${new Date().toISOString().split('T')[0]}.pdf`);
};

export const exportAdminMISReportToCSV = (data: any) => {
  let csvRows = ["section,type,field_1,field_2,field_3,field_4,field_5"];
  
  // Financials
  csvRows.push(`FINANCIAL,valuation,total_cost,${data.stats.total_cost_value},,,`);
  csvRows.push(`FINANCIAL,valuation,total_retail,${data.stats.total_retail_value},,,`);
  csvRows.push(`FINANCIAL,valuation,potential_profit,${data.stats.total_retail_value - data.stats.total_cost_value},,,`);

  // Movement
  csvRows.push(`MOVEMENT,units,stock_in,${data.movement.stock_in},,,`);
  csvRows.push(`MOVEMENT,units,stock_out,${data.movement.stock_out},,,`);

  // Fast Moving
  data.top_moving.forEach((p: any) => {
    csvRows.push(`FAST_MOVING,item,${p.brand_name},${p.units_sold},${p.current_stock},,`);
  });

  // Dead Stock
  data.dead_stock.forEach((p: any) => {
    csvRows.push(`DEAD_STOCK,item,${p.brand_name},${p.current_stock},,,`);
  });

  // Expiry
  data.expiring.forEach((p: any) => {
    csvRows.push(`EXPIRY,risk,${p.brand_name},${p.expiry_date},${p.quantity},,`);
  });

  const csvContent = csvRows.join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const fileName = `Admin_MIS_Data_${new Date().toISOString().split('T')[0]}.csv`;
  
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.setAttribute("href", url);
  link.setAttribute("download", fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const exportOperationalReportToCSV = (data: OperationalReportExportData) => {
  // Helpers for normalization
  const formatDate = (dateStr: string) => {
    if (!dateStr) return 'N/A';
    try {
      return new Date(dateStr).toISOString().split('T')[0]; // YYYY-MM-DD
    } catch {
      return 'N/A';
    }
  };

  const cleanText = (text: any) => {
    if (text === null || text === undefined || text === '') return 'N/A';
    // Shorten categories (Prescription Medicines (Rx) -> Rx)
    let cleaned = String(text);
    if (cleaned.toLowerCase().includes('prescription') || cleaned.toLowerCase().includes('(rx)')) return 'Rx';
    if (cleaned.toLowerCase().includes('otc') || cleaned.toLowerCase().includes('over-the-counter')) return 'OTC';
    
    // Escaping for CSV
    if (cleaned.includes(',') || cleaned.includes('"')) {
      return `"${cleaned.replace(/"/g, '""')}"`;
    }
    return cleaned;
  };

  // Header for normalized structure
  let rows = ["section,type,field_1,field_2,field_3,field_4,field_5"];

  // 1. SUMMARY SECTION
  rows.push(`SUMMARY,kpi,total_products,${data.stats.total_products || 0},,,`);
  rows.push(`SUMMARY,kpi,low_stock_count,${data.stats.low_stock_count || 0},,,`);
  rows.push(`SUMMARY,kpi,stockout_count,${data.stats.stockout_count || 0},,,`);
  rows.push(`SUMMARY,kpi,expiring_30_days,${data.stats.expiring_30_days || 0},,,`);
  rows.push(`SUMMARY,kpi,expiring_60_days,${data.stats.expiring_60_days || 0},,,`);
  rows.push(`SUMMARY,kpi,expired_count,${data.stats.expired_count || 0},,,`);

  // 2. LOW_OUT_OF_STOCK SECTION
  if (data.low_stock && data.low_stock.length > 0) {
    data.low_stock.forEach(item => {
      rows.push(`LOW_OUT_OF_STOCK,item,${cleanText(item.brand_name)},${cleanText(item.category)},${item.stock || 0},${item.reorder_point || 0},${cleanText(item.status)}`);
    });
  } else {
    rows.push(`LOW_OUT_OF_STOCK,fallback,No data,N/A,N/A,N/A,N/A`);
  }

  // 3. EXPIRING SECTION
  if (data.expiring && data.expiring.length > 0) {
    data.expiring.forEach(item => {
      rows.push(`EXPIRING,item,${cleanText(item.brand_name)},${formatDate(item.expiry_date)},${item.days_to_expiry || 0},${cleanText(item.risk_level)},`);
    });
  } else {
    rows.push(`EXPIRING,fallback,No items expiring soon,N/A,N/A,N/A,`);
  }

  // 4. RECENT_ACTIVITY SECTION
  if (data.activity && data.activity.length > 0) {
    data.activity.forEach(item => {
      rows.push(`RECENT_ACTIVITY,record,${formatDate(item.date)},${cleanText(item.activity)},${cleanText(item.type)},${item.quantity || 0},${cleanText(item.supplier)}`);
    });
  } else {
    rows.push(`RECENT_ACTIVITY,fallback,No activity for selected period,N/A,N/A,N/A,N/A`);
  }

  // 5. TOP_FAST_MOVING SECTION
  if (data.top_moving && data.top_moving.length > 0) {
    data.top_moving.forEach(item => {
      rows.push(`TOP_MOVING,item,${cleanText(item.brand_name)},${item.sold || 0},${item.current_stock || 0},,`);
    });
  }

  const csvContent = rows.join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const fileName = `Operational_Report_${formatDate(new Date().toISOString())}.csv`;
  
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.setAttribute("href", url);
  link.setAttribute("download", fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
