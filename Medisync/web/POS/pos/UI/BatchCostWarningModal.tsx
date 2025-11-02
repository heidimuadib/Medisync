import React, { useState, useEffect } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Box, Typography, Grid, TextField, Chip, Alert } from '@mui/material';
import WarningIcon from '@mui/icons-material/Warning';
import ErrorIcon from '@mui/icons-material/Error';

type Issue = {
  productId: string;
  productName?: string;
  sellPrice: number;
  requested: number;
  totalAvailable: number;
  allocations: Array<{ batchNo: string | null; quantity: number; costPrice: number | null; expiry: string | Date | null; costExceedsSell: boolean }>;
  mixedCost: boolean;
  needsMultipleBatches: boolean;
  hasCostPriceWarning: boolean;
};

export default function BatchCostWarningModal({ open, onClose, issues, onProceed }: {
  open: boolean;
  onClose: () => void;
  issues: Issue[];
  onProceed: (overrides: { [productId: string]: number }) => void;
}) {
  const [overrides, setOverrides] = useState<{ [productId: string]: string }>({});

  useEffect(() => {
    if (open) setOverrides({});
  }, [open]);

  const handleProceed = () => {
    const parsed: { [productId: string]: number } = {};
    Object.entries(overrides).forEach(([pid, val]) => {
      const num = Number(val);
      if (!isNaN(num) && num > 0) parsed[pid] = num;
    });
    onProceed(parsed);
  };

  const hasCostPriceWarnings = issues.some(issue => issue.hasCostPriceWarning);
  const hasMixedCosts = issues.some(issue => issue.mixedCost);

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle sx={{ fontWeight: 800, color: '#1e293b', pb: 1 }}>
        {hasCostPriceWarnings ? '⚠️ Cost Price Warning (FEFO)' : 'Mixed Cost Detected (FEFO)'}
      </DialogTitle>
      <DialogContent sx={{ pt: 2 }}>
        {hasCostPriceWarnings && (
          <Alert 
            severity="error" 
            icon={<ErrorIcon />}
            sx={{ mb: 2, borderRadius: 2 }}
          >
            <Typography sx={{ fontWeight: 600, mb: 0.5 }}>
              Some batch cost prices exceed the current sell price!
            </Typography>
            <Typography variant="body2">
              You will be selling at a loss. Please update the sell price in Products or adjust the unit price below before proceeding.
            </Typography>
          </Alert>
        )}
        
        {hasMixedCosts && !hasCostPriceWarnings && (
          <Alert severity="info" sx={{ mb: 2, borderRadius: 2 }}>
            <Typography variant="body2">
              Some products will be fulfilled from multiple batches with different cost prices. You can override the unit price if needed.
            </Typography>
          </Alert>
        )}

        <Grid container spacing={2}>
          {issues.map((issue) => (
            <Grid key={issue.productId} item xs={12}>
              <Box sx={{ 
                p: 2, 
                border: issue.hasCostPriceWarning 
                  ? '2px solid #ef4444' 
                  : '1px solid rgba(0,0,0,0.08)', 
                borderRadius: 2, 
                bgcolor: issue.hasCostPriceWarning 
                  ? 'rgba(239, 68, 68, 0.05)' 
                  : 'rgba(248,250,252,0.6)' 
              }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                  <Box sx={{ flex: 1 }}>
                    <Typography sx={{ fontWeight: 700, color: '#1e293b', fontSize: '1.05rem', mb: 0.5 }}>
                      {issue.productName || issue.productId}
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
                      <Chip 
                        label={`Requested: ${issue.requested}`} 
                        size="small" 
                        color="primary" 
                        variant="outlined" 
                      />
                      <Typography sx={{ color: '#64748b', fontSize: '0.9rem', fontWeight: 600 }}>
                        Current Sell Price: <Box component="span" sx={{ color: '#3b82f6', fontWeight: 700 }}>₱{issue.sellPrice.toFixed(2)}</Box>
                      </Typography>
                    </Box>
                  </Box>
                  {issue.hasCostPriceWarning && (
                    <Chip 
                      icon={<WarningIcon />}
                      label="Cost > Sell" 
                      color="error" 
                      size="small"
                      sx={{ fontWeight: 700 }}
                    />
                  )}
                </Box>
                
                <Box sx={{ pl: 1, mb: 2 }}>
                  {issue.allocations.map((a, idx) => {
                    const costExceeds = a.costExceedsSell;
                    return (
                      <Box 
                        key={idx} 
                        sx={{ 
                          display: 'flex', 
                          gap: 2, 
                          alignItems: 'center',
                          mb: 1,
                          p: 1,
                          borderRadius: 1,
                          bgcolor: costExceeds ? 'rgba(239, 68, 68, 0.1)' : 'transparent',
                          border: costExceeds ? '1px solid rgba(239, 68, 68, 0.3)' : 'none'
                        }}
                      >
                        <Typography sx={{ minWidth: 120, fontWeight: 600 }}>Batch: {a.batchNo || '—'}</Typography>
                        <Typography sx={{ minWidth: 80 }}>Qty: {a.quantity}</Typography>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography sx={{ fontWeight: costExceeds ? 700 : 500, color: costExceeds ? '#ef4444' : '#475569' }}>
                            Cost: ₱{Number(a.costPrice ?? 0).toFixed(2)}
                          </Typography>
                          {costExceeds && (
                            <>
                              <Typography sx={{ color: '#ef4444' }}>→</Typography>
                              <Typography sx={{ color: '#ef4444', fontWeight: 700 }}>
                                ₱{(Number(a.costPrice ?? 0) - issue.sellPrice).toFixed(2)} LOSS
                              </Typography>
                            </>
                          )}
                        </Box>
                      </Box>
                    );
                  })}
                </Box>
                
                <Box sx={{ mt: 1.5 }}>
                  <TextField
                    label="Override Unit Sell Price (optional)"
                    value={overrides[issue.productId] ?? ''}
                    onChange={(e) => setOverrides((prev) => ({ ...prev, [issue.productId]: e.target.value }))}
                    type="number"
                    size="small"
                    fullWidth
                    helperText={issue.hasCostPriceWarning ? "Update sell price to avoid selling at a loss" : "Optional: Adjust price for this transaction"}
                    InputProps={{ 
                      sx: { borderRadius: 2 },
                      startAdornment: <Typography sx={{ color: '#64748b', mr: 1 }}>₱</Typography>
                    }}
                    error={issue.hasCostPriceWarning && !overrides[issue.productId]}
                  />
                </Box>
              </Box>
            </Grid>
          ))}
        </Grid>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 3, pt: 2 }}>
        <Button onClick={onClose} sx={{ fontWeight: 600, color: '#64748b' }}>
          Cancel
        </Button>
        <Button 
          variant="contained" 
          onClick={handleProceed} 
          sx={{ 
            fontWeight: 700,
            bgcolor: hasCostPriceWarnings ? '#ef4444' : '#3b82f6',
            '&:hover': {
              bgcolor: hasCostPriceWarnings ? '#dc2626' : '#2563eb'
            }
          }}
        >
          {hasCostPriceWarnings ? 'Proceed Anyway (At Loss)' : 'Continue'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}


