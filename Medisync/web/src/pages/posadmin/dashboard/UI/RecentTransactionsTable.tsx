import React from 'react';
import { Card, CardContent, Typography, Table, TableHead, TableRow, TableCell, TableBody, Chip } from '@mui/material';

export default function RecentTransactionsTable({ transactions }: { transactions: any[] }) {
  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: '24px',
        background: 'rgba(255, 255, 255, 0.7)',
        backdropFilter: 'blur(12px)',
        border: '1px solid rgba(255, 255, 255, 0.6)',
        boxShadow: '0 4px 6px rgba(0,0,0,0.02)'
      }}
    >
      <CardContent sx={{ p: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, color: '#1e293b', mb: 3 }}>
          Recent Transactions
        </Typography>
        <Table size="medium">
          <TableHead>
            <TableRow>
              <TableCell sx={{ fontWeight: 600, color: '#64748b', borderBottom: '1px solid rgba(226, 232, 240, 0.8)' }}>Time</TableCell>
              <TableCell sx={{ fontWeight: 600, color: '#64748b', borderBottom: '1px solid rgba(226, 232, 240, 0.8)' }}>Product</TableCell>
              <TableCell sx={{ fontWeight: 600, color: '#64748b', borderBottom: '1px solid rgba(226, 232, 240, 0.8)' }}>Amount</TableCell>
              <TableCell sx={{ fontWeight: 600, color: '#64748b', borderBottom: '1px solid rgba(226, 232, 240, 0.8)' }}>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {transactions.map(t => (
              <TableRow
                key={t.id}
                sx={{
                  '&:last-child td, &:last-child th': { border: 0 },
                  transition: 'background-color 0.2s',
                  '&:hover': { bgcolor: 'rgba(241, 245, 249, 0.5)' }
                }}
              >
                <TableCell sx={{ color: '#64748b', borderBottom: '1px solid rgba(226, 232, 240, 0.6)' }}>{t.time}</TableCell>
                <TableCell sx={{ fontWeight: 500, color: '#334155', borderBottom: '1px solid rgba(226, 232, 240, 0.6)' }}>{t.product}</TableCell>
                <TableCell sx={{ fontWeight: 600, color: '#1e293b', borderBottom: '1px solid rgba(226, 232, 240, 0.6)' }}>₱{t.amount}</TableCell>
                <TableCell sx={{ borderBottom: '1px solid rgba(226, 232, 240, 0.6)' }}>
                  <Chip
                    label={t.status}
                    size="small"
                    sx={{
                      borderRadius: '8px',
                      fontWeight: 600,
                      height: 24,
                      fontSize: '0.75rem',
                      ...(t.status === 'Paid' ? {
                        bgcolor: 'rgba(34, 197, 94, 0.1)', color: '#16a34a'
                      } : t.status === 'Refunded' ? {
                        bgcolor: 'rgba(245, 158, 11, 0.1)', color: '#d97706'
                      } : {
                        bgcolor: 'rgba(148, 163, 184, 0.1)', color: '#64748b'
                      })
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

