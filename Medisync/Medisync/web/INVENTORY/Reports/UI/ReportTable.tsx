import React, { useState, useMemo } from 'react';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableContainer, 
  TableHead, 
  TableRow, 
  Paper,
  Typography,
  Box,
  Chip,
  IconButton,
  Tooltip,
  TextField,
  InputAdornment,
  TableSortLabel,
  TablePagination
} from '@mui/material';
import { 
  Search, 
  TrendingUp, 
  TrendingDown, 
  Warning, 
  CheckCircle,
  FilterList,
  Download
} from '@mui/icons-material';
import { ReportType } from '../brain/useReports';

interface ReportTableProps {
  reportType: ReportType;
  data: any[];
  dateFrom: string;
  dateTo: string;
}

const ReportTable: React.FC<ReportTableProps> = ({ 
  reportType, 
  data, 
  dateFrom, 
  dateTo 
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<string>('');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const mockData = useMemo(() => {
    switch (reportType) {
      case 'inventoryValue':
        return [
          { 
            id: 1, 
            product: 'Paracetamol 500mg', 
            category: 'OTC Medications', 
            currentStock: 2450, 
            unitCost: 5.50, 
            totalValue: 13475, 
            trend: 'up',
            change: 12.5
          },
          { 
            id: 2, 
            product: 'Aspirin 100mg', 
            category: 'OTC Medications', 
            currentStock: 1890, 
            unitCost: 3.20, 
            totalValue: 6048, 
            trend: 'down',
            change: -3.2
          },
          { 
            id: 3, 
            product: 'Insulin Pen', 
            category: 'Prescription Drugs', 
            currentStock: 156, 
            unitCost: 125.00, 
            totalValue: 19500, 
            trend: 'up',
            change: 8.7
          }
        ];
      
      case 'stockouts':
        return [
          { 
            id: 1, 
            product: 'Paracetamol 500mg', 
            category: 'OTC Medications', 
            lastStockout: '2024-06-15', 
            frequency: 8, 
            impact: 'High',
            daysOut: 3,
            estimatedLoss: 2450
          },
          { 
            id: 2, 
            product: 'Insulin Pen', 
            category: 'Prescription Drugs', 
            lastStockout: '2024-06-10', 
            frequency: 6, 
            impact: 'High',
            daysOut: 2,
            estimatedLoss: 1875
          }
        ];
      
      default:
        return [];
    }
  }, [reportType]);

  const filteredData = useMemo(() => {
    let filtered = mockData.filter(item => 
      Object.values(item).some(value => 
        String(value).toLowerCase().includes(searchTerm.toLowerCase())
      )
    );

    if (sortField) {
      filtered.sort((a, b) => {
        const aVal = a[sortField as keyof typeof a];
        const bVal = b[sortField as keyof typeof b];
        
        if (typeof aVal === 'number' && typeof bVal === 'number') {
          return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
        }
        
        const aStr = String(aVal).toLowerCase();
        const bStr = String(bVal).toLowerCase();
        
        if (sortDirection === 'asc') {
          return aStr.localeCompare(bStr);
        } else {
          return bStr.localeCompare(aStr);
        }
      });
    }

    return filtered;
  }, [mockData, searchTerm, sortField, sortDirection]);

  const paginatedData = useMemo(() => {
    const start = page * rowsPerPage;
    return filteredData.slice(start, start + rowsPerPage);
  }, [filteredData, page, rowsPerPage]);

  const getColumns = () => {
    switch (reportType) {
      case 'inventoryValue':
        return [
          { key: 'product', label: 'Product', sortable: true },
          { key: 'category', label: 'Category', sortable: true },
          { key: 'currentStock', label: 'Current Stock', sortable: true },
          { key: 'unitCost', label: 'Unit Cost', sortable: true },
          { key: 'totalValue', label: 'Total Value', sortable: true },
          { key: 'trend', label: 'Trend', sortable: false }
        ];
      
      case 'stockouts':
        return [
          { key: 'product', label: 'Product', sortable: true },
          { key: 'category', label: 'Category', sortable: true },
          { key: 'lastStockout', label: 'Last Stockout', sortable: true },
          { key: 'frequency', label: 'Frequency', sortable: true },
          { key: 'impact', label: 'Impact', sortable: true },
          { key: 'estimatedLoss', label: 'Est. Loss', sortable: true }
        ];
      
      default:
        return [];
    }
  };

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const getCellContent = (row: any, column: any) => {
    const value = row[column.key];
    
    switch (column.key) {
      case 'trend':
        return (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            {value === 'up' ? (
              <TrendingUp sx={{ color: '#10b981', fontSize: 16 }} />
            ) : value === 'down' ? (
              <TrendingDown sx={{ color: '#ef4444', fontSize: 16 }} />
            ) : (
              <Box sx={{ width: 16, height: 16, bgcolor: '#64748b', borderRadius: '50%' }} />
            )}
            <Typography variant="body2" sx={{ 
              color: value === 'up' ? '#10b981' : value === 'down' ? '#ef4444' : '#64748b',
              fontWeight: 600
            }}>
              {row.change ? `${row.change > 0 ? '+' : ''}${row.change}%` : 'Stable'}
            </Typography>
          </Box>
        );
      
      case 'impact':
        const color = value === 'High' ? '#ef4444' : value === 'Medium' ? '#f59e0b' : '#10b981';
        return (
          <Chip 
            label={value} 
            size="small" 
            sx={{ 
              bgcolor: `${color}20`,
              color: color,
              fontWeight: 600,
              fontSize: '0.75rem'
            }} 
          />
        );
      
      case 'totalValue':
      case 'estimatedLoss':
        return (
          <Typography variant="body2" sx={{ fontWeight: 600, color: '#0f172a' }}>
          ₱{Number(value).toLocaleString()}
          </Typography>
        );
      
      case 'unitCost':
        return (
          <Typography variant="body2" sx={{ fontWeight: 600, color: '#0f172a' }}>
            ₱{Number(value).toFixed(2)}
          </Typography>
        );
      
      default:
        return (
          <Typography variant="body2" sx={{ color: '#64748b' }}>
            {value}
          </Typography>
        );
    }
  };

  const columns = getColumns();

  return (
    <Box>
      {/* Table Header */}
      <Box sx={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        mb: 3
      }}>
        <Typography variant="h6" sx={{ fontWeight: 700, color: '#0f172a' }}>
          📋 Detailed Analysis
        </Typography>
        
        <Box sx={{ display: 'flex', gap: 1 }}>
          <TextField
            placeholder="Search..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            size="small"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search sx={{ color: '#64748b', fontSize: 18 }} />
                </InputAdornment>
              ),
            }}
            sx={{ 
              minWidth: 200,
              '& .MuiOutlinedInput-root': {
                borderRadius: 3,
                bgcolor: '#f8fafc'
              }
            }}
          />
          <Tooltip title="Export Table">
            <IconButton sx={{ bgcolor: 'rgba(16,185,129,0.1)', '&:hover': { bgcolor: 'rgba(16,185,129,0.2)' } }}>
              <Download sx={{ color: '#10b981' }} />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* Table */}
      <TableContainer 
        component={Paper} 
        sx={{ 
          borderRadius: 4,
          boxShadow: '0 8px 32px rgba(59,130,246,0.10)',
          background: 'rgba(255,255,255,0.85)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(59,130,246,0.10)'
        }}
      >
    <Table size="small">
      <TableHead>
            <TableRow sx={{ 
              background: 'linear-gradient(90deg, #f0f4ff 0%, #e0e7ef 100%)',
              '& .MuiTableCell-head': {
                fontWeight: 800,
                color: '#0f172a',
                letterSpacing: 1,
                fontSize: '0.9rem',
                borderBottom: '2px solid #3b82f6'
              }
            }}>
              {columns.map(column => (
                <TableCell key={column.key}>
                  {column.sortable ? (
                    <TableSortLabel
                      active={sortField === column.key}
                      direction={sortField === column.key ? sortDirection : 'asc'}
                      onClick={() => handleSort(column.key)}
                      sx={{ fontWeight: 800 }}
                    >
                      {column.label}
                    </TableSortLabel>
                  ) : (
                    column.label
                  )}
                </TableCell>
              ))}
        </TableRow>
      </TableHead>
      <TableBody>
            {paginatedData.map((row, index) => (
              <TableRow 
                key={row.id || index}
                sx={{ 
                  transition: 'background 0.2s',
                  '&:hover': { background: 'rgba(59,130,246,0.07)' },
                  '&:nth-of-type(even)': { background: 'rgba(248,250,252,0.5)' }
                }}
              >
                {columns.map(column => (
                  <TableCell key={column.key}>
                    {getCellContent(row, column)}
                  </TableCell>
                ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </TableContainer>

      {/* Pagination */}
      <TablePagination
        component="div"
        count={filteredData.length}
        page={page}
        onPageChange={(_, newPage) => setPage(newPage)}
        rowsPerPage={rowsPerPage}
        onRowsPerPageChange={(e) => {
          setRowsPerPage(parseInt(e.target.value, 10));
          setPage(0);
        }}
        rowsPerPageOptions={[5, 10, 25, 50]}
        sx={{ 
          mt: 2,
          '& .MuiTablePagination-toolbar': {
            color: '#64748b'
          }
        }}
      />
    </Box>
  );
};

export default ReportTable;
