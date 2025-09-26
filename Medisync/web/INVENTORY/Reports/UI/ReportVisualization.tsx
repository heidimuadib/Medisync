import React, { useMemo } from 'react';
import { 
  Box, 
  Typography, 
  Grid, 
  Card, 
  CardContent,
  LinearProgress,
  Chip,
  Tooltip
} from '@mui/material';
import { 
  TrendingUp, 
  TrendingDown, 
  Warning, 
  CheckCircle,
  Inventory,
  Timeline,
  Assessment,
  Analytics
} from '@mui/icons-material';
import { ReportType } from '../brain/useReports';

interface ReportVisualizationProps {
  reportType: ReportType;
  data: any[];
  dateFrom: string;
  dateTo: string;
}

const ReportVisualization: React.FC<ReportVisualizationProps> = ({ 
  reportType, 
  data, 
  dateFrom, 
  dateTo 
}) => {
  
  const chartData = useMemo(() => {
    // Mock data generation based on report type
    switch (reportType) {
      case 'inventoryValue':
        return {
          trend: [
            { month: 'Jan', value: 5000 },
            { month: 'Feb', value: 12000 },
            { month: 'Mar', value: 18000 },
            { month: 'Apr', value: 25000 },
            { month: 'May', value: 35000 },
            { month: 'Jun', value: 52000 }
          ]
        };
      
      case 'stockouts':
        return {
          historical: [
            { month: 'Jan', stockouts: 12, impact: 'High' },
            { month: 'Feb', stockouts: 8, impact: 'Medium' },
            { month: 'Mar', stockouts: 15, impact: 'High' },
            { month: 'Apr', stockouts: 6, impact: 'Low' },
            { month: 'May', stockouts: 9, impact: 'Medium' },
            { month: 'Jun', stockouts: 4, impact: 'Low' }
          ]
        };
      
      case 'expiry':
        return {
          expiredVsSold: [
            { month: 'Jan', expired: 45, sold: 1250, wasteRate: 3.5 },
            { month: 'Feb', expired: 38, sold: 1180, wasteRate: 3.1 },
            { month: 'Mar', expired: 52, sold: 1320, wasteRate: 3.8 },
            { month: 'Apr', expired: 29, sold: 1450, wasteRate: 2.0 },
            { month: 'May', expired: 41, sold: 1380, wasteRate: 2.9 },
            { month: 'Jun', expired: 33, sold: 1520, wasteRate: 2.1 }
          ]
        };
      
      case 'fastSlowMovers':
        return {
          fastMovers: [
            { name: 'Paracetamol 500mg', sales: 2450, revenue: 12250, rank: 1 },
            { name: 'Aspirin 100mg', sales: 1890, revenue: 9450, rank: 2 },
            { name: 'Bandages', sales: 1650, revenue: 4950, rank: 3 },
            { name: 'Thermometer', sales: 1420, revenue: 14200, rank: 4 },
            { name: 'Blood Pressure Monitor', sales: 1280, revenue: 25600, rank: 5 }
          ]
        };
      
      case 'supplierPerformance':
        return {
          onTimeDelivery: [
            { supplier: 'MedSupply Co', onTime: 94, avgLeadTime: 3.2, rating: 'Excellent' },
            { supplier: 'PharmaDirect', onTime: 87, avgLeadTime: 4.1, rating: 'Good' },
            { supplier: 'HealthTech Inc', onTime: 76, avgLeadTime: 5.8, rating: 'Fair' },
            { supplier: 'MedEquip Ltd', onTime: 92, avgLeadTime: 2.9, rating: 'Excellent' }
          ]
        };
      
      case 'inventoryTurnover':
        return {
          itr: [
            { month: 'Jan', turnover: 4.2, carryingCost: 8500 },
            { month: 'Feb', turnover: 4.8, carryingCost: 9200 },
            { month: 'Mar', turnover: 3.9, carryingCost: 8800 },
            { month: 'Apr', turnover: 5.1, carryingCost: 7800 },
            { month: 'May', turnover: 4.6, carryingCost: 8200 },
            { month: 'Jun', turnover: 5.3, carryingCost: 7600 }
          ]
        };
      
      default:
        return null;
    }
  }, [reportType]);

  const renderInventoryValueChart = () => (
    <Box>
      <Typography variant="h6" sx={{ mb: 3, fontWeight: 700, color: '#0f172a' }}>
        Inventory Value Trend
      </Typography>
      <Box sx={{ 
        display: 'flex', 
        alignItems: 'end', 
        height: 280, 
        gap: 2,
        p: 2,
        bgcolor: 'rgba(248,250,252,0.5)',
        borderRadius: 3,
        border: '1px solid rgba(59,130,246,0.1)'
      }}>
        {chartData?.trend?.map((item, index) => (
          <Box key={index} sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <Box 
              sx={{ 
                height: `${(item.value / 60000) * 200}px`,
                width: '100%',
                bgcolor: '#10b981',
                borderRadius: '6px 6px 0 0',
                mb: 2,
                transition: 'all 0.3s ease',
                position: 'relative',
                '&:hover': { 
                  bgcolor: '#059669', 
                  transform: 'scale(1.05)',
                  boxShadow: '0 4px 20px rgba(16,185,129,0.3)'
                }
              }}
            />
            <Typography variant="body2" sx={{ fontWeight: 600, color: '#0f172a', mb: 0.5 }}>
              {item.month}
            </Typography>
            <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.75rem' }}>
              ₱{(item.value / 1000).toFixed(0)}k
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );

  const renderStockoutsChart = () => (
    <Box>
      <Typography variant="h6" sx={{ mb: 3, fontWeight: 700, color: '#0f172a' }}>
        Historical Stockouts
      </Typography>
      <Box sx={{ 
        display: 'flex', 
        alignItems: 'end', 
        height: 280, 
        gap: 2,
        p: 2,
        bgcolor: 'rgba(248,250,252,0.5)',
        borderRadius: 3,
        border: '1px solid rgba(239,68,68,0.1)'
      }}>
        {chartData?.historical?.map((item, index) => (
          <Box key={index} sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <Box 
              sx={{ 
                height: `${(item.stockouts / 20) * 200}px`,
                width: '100%',
                bgcolor: item.impact === 'High' ? '#ef4444' : item.impact === 'Medium' ? '#f59e0b' : '#10b981',
                borderRadius: '6px 6px 0 0',
                mb: 2,
                transition: 'all 0.3s ease',
                '&:hover': { 
                  transform: 'scale(1.05)',
                  boxShadow: '0 4px 20px rgba(0,0,0,0.2)'
                }
              }}
            />
            <Typography variant="body2" sx={{ fontWeight: 600, color: '#0f172a', mb: 0.5 }}>
              {item.month}
            </Typography>
            <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.75rem' }}>
              {item.stockouts}
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );

  const renderExpiryChart = () => (
    <Box>
      <Typography variant="h6" sx={{ mb: 3, fontWeight: 700, color: '#0f172a' }}>
        Expired vs Sold Items Trend
      </Typography>
      <Box sx={{ 
        display: 'flex', 
        alignItems: 'end', 
        height: 280, 
        gap: 2,
        p: 2,
        bgcolor: 'rgba(248,250,252,0.5)',
        borderRadius: 3,
        border: '1px solid rgba(245,158,11,0.1)'
      }}>
        {chartData?.expiredVsSold?.map((item, index) => (
          <Box key={index} sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <Box sx={{ display: 'flex', alignItems: 'end', gap: 1, height: 200 }}>
              <Box 
                sx={{ 
                  height: `${(item.sold / 1600) * 150}px`,
                  width: '12px',
                  bgcolor: '#10b981',
                  borderRadius: '3px 3px 0 0'
                }}
              />
              <Box 
                sx={{ 
                  height: `${(item.expired / 60) * 150}px`,
                  width: '12px',
                  bgcolor: '#ef4444',
                  borderRadius: '3px 3px 0 0'
                }}
              />
            </Box>
            <Typography variant="body2" sx={{ fontWeight: 600, color: '#0f172a', mb: 0.5, mt: 1 }}>
              {item.month}
            </Typography>
            <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.75rem' }}>
              {item.wasteRate}%
            </Typography>
          </Box>
        ))}
      </Box>
      <Box sx={{ display: 'flex', gap: 3, mt: 2, justifyContent: 'center' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <Box sx={{ width: 12, height: 12, bgcolor: '#10b981', borderRadius: 1 }} />
          <Typography variant="caption">Sold</Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <Box sx={{ width: 12, height: 12, bgcolor: '#ef4444', borderRadius: 1 }} />
          <Typography variant="caption">Expired</Typography>
        </Box>
      </Box>
    </Box>
  );

  const renderFastSlowMoversChart = () => (
    <Box>
      <Typography variant="h6" sx={{ mb: 3, fontWeight: 700, color: '#0f172a' }}>
        Top Fast Movers
      </Typography>
      <Box sx={{ 
        p: 2, 
        bgcolor: 'rgba(248,250,252,0.5)', 
        borderRadius: 3,
        border: '1px solid rgba(16,185,129,0.1)'
      }}>
        {chartData?.fastMovers?.map((item, index) => (
          <Box key={index} sx={{ mb: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body2" sx={{ fontWeight: 600, color: '#0f172a' }}>
                #{item.rank} {item.name}
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 700, color: '#10b981' }}>
                {item.sales} sold
              </Typography>
            </Box>
            <LinearProgress 
              variant="determinate" 
              value={(item.sales / 2500) * 100} 
              sx={{ 
                height: 6, 
                borderRadius: 3,
                bgcolor: 'rgba(16,185,129,0.1)',
                '& .MuiLinearProgress-bar': {
                  bgcolor: '#10b981',
                  borderRadius: 3
                }
              }} 
            />
          </Box>
        ))}
      </Box>
    </Box>
  );

  const renderSupplierPerformanceChart = () => (
    <Box>
      <Typography variant="h6" sx={{ mb: 3, fontWeight: 700, color: '#0f172a' }}>
        On-Time Delivery Performance
      </Typography>
      <Box sx={{ 
        p: 2, 
        bgcolor: 'rgba(248,250,252,0.5)', 
        borderRadius: 3,
        border: '1px solid rgba(139,92,246,0.1)'
      }}>
        {chartData?.onTimeDelivery?.map((supplier, index) => (
          <Box key={index} sx={{ mb: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body2" sx={{ fontWeight: 600, color: '#0f172a' }}>
                {supplier.supplier}
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 700, color: '#8b5cf6' }}>
                {supplier.onTime}%
              </Typography>
            </Box>
            <LinearProgress 
              variant="determinate" 
              value={supplier.onTime} 
              sx={{ 
                height: 8, 
                borderRadius: 4,
                bgcolor: 'rgba(139,92,246,0.1)',
                '& .MuiLinearProgress-bar': {
                  bgcolor: supplier.rating === 'Excellent' ? '#10b981' : supplier.rating === 'Good' ? '#3b82f6' : '#f59e0b',
                  borderRadius: 4
                }
              }} 
            />
            <Typography variant="caption" sx={{ color: '#64748b', mt: 0.5 }}>
              Avg. Lead Time: {supplier.avgLeadTime} days
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );

  const renderInventoryTurnoverChart = () => (
    <Box>
      <Typography variant="h6" sx={{ mb: 3, fontWeight: 700, color: '#0f172a' }}>
        Inventory Turnover Ratio Trend
      </Typography>
      <Box sx={{ 
        display: 'flex', 
        alignItems: 'end', 
        height: 280, 
        gap: 2,
        p: 2,
        bgcolor: 'rgba(248,250,252,0.5)',
        borderRadius: 3,
        border: '1px solid rgba(6,182,212,0.1)'
      }}>
        {chartData?.itr?.map((item, index) => (
          <Box key={index} sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <Box 
              sx={{ 
                height: `${(item.turnover / 6) * 200}px`,
                width: '100%',
                bgcolor: '#06b6d4',
                borderRadius: '6px 6px 0 0',
                mb: 2,
                transition: 'all 0.3s ease',
                '&:hover': { 
                  bgcolor: '#0891b2', 
                  transform: 'scale(1.05)',
                  boxShadow: '0 4px 20px rgba(6,182,212,0.3)'
                }
              }}
            />
            <Typography variant="body2" sx={{ fontWeight: 600, color: '#0f172a', mb: 0.5 }}>
              {item.month}
            </Typography>
            <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.75rem' }}>
              {item.turnover}x
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );

  const renderChart = () => {
    switch (reportType) {
      case 'inventoryValue':
        return renderInventoryValueChart();
      case 'stockouts':
        return renderStockoutsChart();
      case 'expiry':
        return renderExpiryChart();
      case 'fastSlowMovers':
        return renderFastSlowMoversChart();
      case 'supplierPerformance':
        return renderSupplierPerformanceChart();
      case 'inventoryTurnover':
        return renderInventoryTurnoverChart();
      default:
        return (
          <Box sx={{ textAlign: 'center', py: 8 }}>
            <Analytics sx={{ fontSize: 64, color: '#64748b', mb: 2 }} />
            <Typography variant="h6" sx={{ color: '#64748b' }}>
              Select a report type to view analytics
            </Typography>
          </Box>
        );
    }
  };

  return (
    <Box>
      {renderChart()}
    </Box>
  );
};

export default ReportVisualization;