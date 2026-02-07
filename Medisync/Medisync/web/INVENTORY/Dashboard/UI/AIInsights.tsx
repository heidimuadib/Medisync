import React from 'react';
import { Card, CardContent, Typography, Box } from '@mui/material';

interface AIInsightsProps {
  suggestions: { text: string }[];
}

export default function AIInsights({ suggestions }: AIInsightsProps) {
  return (
    <Card sx={{
      borderRadius: 4,
      border: '1px solid rgba(255,255,255,0.25)',
      bgcolor: 'rgba(255,255,255,0.25)',
      backdropFilter: 'blur(18px)',
      boxShadow: '0 12px 40px rgba(59,130,246,0.25)'
    }}>
      <CardContent>
        <Typography variant="overline" sx={{ fontWeight: 800, color: '#0f172a' }}>AI Insights</Typography>
        <Box sx={{ mt: 1, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          {suggestions.length === 0 ? (
            <Typography variant="body2" sx={{ color: '#64748b' }}>No suggestions</Typography>
          ) : (
            suggestions.map((s, idx) => (
              <Box key={idx} sx={{ p: 1.5, borderRadius: 2, border: '1px solid rgba(59,130,246,0.3)', bgcolor: 'rgba(59,130,246,0.08)' }}>
                <Typography variant="body2" sx={{ color: '#0f172a' }}>{s.text}</Typography>
              </Box>
            ))
          )}
        </Box>
      </CardContent>
    </Card>
  );
}


