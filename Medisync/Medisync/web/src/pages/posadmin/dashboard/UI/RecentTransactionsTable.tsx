import React from 'react';
import { Card, CardContent, Typography, Table, TableHead, TableRow, TableCell, TableBody, Chip } from '@mui/material';
import { formatPHP } from '../../../../services/currencyUtils';

export default function RecentTransactionsTable({ transactions }: { transactions: any[] }) {
  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: '24px',
        background: 'rgba(255, 255, 255, 0.7)',
        backdropFilter: 'blur(24px) saturate(180%)',
        border: '1px solid rgba(255, 255, 255, 0.5)',
        boxShadow: '0 8px 32px rgba(31, 38, 135, 0.05)',
        fontFamily: "'Outfit', 'Inter', sans-serif"
      }}
    >
      <CardContent sx={{ p: 3.5 }}>
        <Typography variant="h6" sx={{ 
          fontWeight: 800, 
          color: '#1e293b', 
          mb: 3,
          fontFamily: "'Outfit', 'Inter', sans-serif",
          letterSpacing: '-0.02em'
        }}>
          Recent Transactions
        </Typography>
        <Table size="medium">
          <TableHead>
            <TableRow>
              <TableCell sx={{ fontWeight: 700, color: '#64748b', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '2px solid rgba(226, 232, 240, 0.8)', fontFamily: "'Outfit', 'Inter', sans-serif" }}>Time</TableCell>
              <TableCell sx={{ fontWeight: 700, color: '#64748b', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '2px solid rgba(226, 232, 240, 0.8)', fontFamily: "'Outfit', 'Inter', sans-serif" }}>Product</TableCell>
              <TableCell sx={{ fontWeight: 700, color: '#64748b', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '2px solid rgba(226, 232, 240, 0.8)', fontFamily: "'Outfit', 'Inter', sans-serif" }}>Amount</TableCell>
              <TableCell sx={{ fontWeight: 700, color: '#64748b', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '2px solid rgba(226, 232, 240, 0.8)', fontFamily: "'Outfit', 'Inter', sans-serif" }}>Payment</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {(transactions || []).length === 0 ? (
               <TableRow><TableCell colSpan={4} align="center" sx={{ py: 4, color: '#64748b', fontFamily: "'Outfit', sans-serif" }}>No recent activity</TableCell></TableRow>
            ) : (transactions || []).map((t: { id: string; time: string; products?: string; product?: string; amount: number; paymentType?: string }) => (
              <TableRow
                key={t.id}
                sx={{
                  '&:last-child td, &:last-child th': { border: 0 },
                  transition: 'background-color 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                  '&:hover': { bgcolor: 'rgba(59, 130, 246, 0.04)' }
                }}
              >
                <TableCell sx={{ color: '#64748b', fontWeight: 500, borderBottom: '1px solid rgba(226, 232, 240, 0.6)', fontFamily: "'Outfit', 'Inter', sans-serif" }}>{t.time}</TableCell>
                <TableCell sx={{ fontWeight: 600, color: '#334155', borderBottom: '1px solid rgba(226, 232, 240, 0.6)', fontFamily: "'Outfit', 'Inter', sans-serif" }}>{(t.products ?? t.product) || '—'}</TableCell>
                <TableCell sx={{ fontWeight: 800, color: '#0f172a', borderBottom: '1px solid rgba(226, 232, 240, 0.6)', fontFamily: "'Outfit', 'Inter', sans-serif" }}>{formatPHP(t.amount || 0)}</TableCell>
                <TableCell sx={{ borderBottom: '1px solid rgba(226, 232, 240, 0.6)' }}>
                  <Chip
                    label={(t.paymentType || 'CASH').toUpperCase()}
                    size="small"
                    sx={{
                      borderRadius: '8px',
                      fontWeight: 700,
                      height: 24,
                      fontSize: '0.7rem',
                      bgcolor: 'rgba(59, 130, 246, 0.1)',
                      color: '#2563eb',
                      border: '1px solid rgba(59, 130, 246, 0.1)'
                    }}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

