import React from 'react';
import { Card, CardContent, Typography, Table, TableHead, TableRow, TableCell, TableBody, Chip } from '@mui/material';

export default function RecentTransactionsTable({ transactions }) {
  return (
    <Card sx={{ borderRadius: 3, boxShadow: 1 }}>
      <CardContent>
        <Typography variant="subtitle1" sx={{ color: '#64748b', mb: 2 }}>Recent Transactions</Typography>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Time</TableCell>
              <TableCell>Product</TableCell>
              <TableCell>Amount</TableCell>
              <TableCell>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {transactions.map(t => (
              <TableRow key={t.id}>
                <TableCell>{t.time}</TableCell>
                <TableCell>{t.product}</TableCell>
                <TableCell>₱{t.amount}</TableCell>
                <TableCell>
                  <Chip label={t.status} color={t.status==='Paid' ? 'success' : t.status==='Refunded' ? 'warning' : 'default'} size="small" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

