import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { ReportType } from '../brain/useReports';

interface ExportData {
  reportType: ReportType;
  data: any[];
  dateFrom?: string;
  dateTo?: string;
  kpiData?: any;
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
      doc.text(`Total Stock Value: ₱${kpiData.totalStockValue.toLocaleString()}`, 14, startY);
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
        value = value ? `₱${parseFloat(value).toLocaleString()}` : '₱0';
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
      headerRows.push([`Total Stock Value: ₱${kpiData.totalStockValue.toLocaleString()}`]);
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
