import React from 'react';
import { Card, CardContent, Typography, Box, Select, MenuItem } from '@mui/material';
import TopFastMoving from './TopFastMoving';

interface Item { name: string; qty: number }

type RangeOption = '7d' | '30d' | 'month';

interface FastMovingPanelProps {
  items: Item[];
  defaultRange?: RangeOption;
  onRangeChange?: (range: RangeOption) => void;
  embedded?: boolean; // render content without outer Card when true
}

export default function FastMovingPanel({ items, defaultRange = '30d', onRangeChange, embedded = false }: FastMovingPanelProps) {
  const [range, setRange] = React.useState<RangeOption>(defaultRange);

  const handleChange = (_: unknown, value: RangeOption | null) => {
    if (!value) return;
    setRange(value);
    onRangeChange && onRangeChange(value);
  };

  const titleMap: Record<RangeOption, string> = {
    '7d': 'Top 5 Fast-Moving (7d)',
    '30d': 'Top 5 Fast-Moving (30d)',
    'month': 'Top 5 Fast-Moving (This Month)'
  };

  const headerRight = (
    <Select
      size="small"
      value={range}
      onChange={(e) => handleChange(null, e.target.value as RangeOption)}
      sx={{ minWidth: 120 }}
   >
      <MenuItem value="7d">Last 7 days</MenuItem>
      <MenuItem value="30d">Last 30 days</MenuItem>
      <MenuItem value="month">This Month</MenuItem>
    </Select>
  );

  const Content = (
    <TopFastMoving items={items} title={titleMap[range]} showTitle headerRight={headerRight} />
  );

  if (embedded) {
    return <Box>{Content}</Box>;
  }

  return (
    <Card sx={{ borderRadius: 4, border: '1px solid rgba(255,255,255,0.25)', bgcolor: 'rgba(255,255,255,0.25)', backdropFilter: 'blur(18px)', boxShadow: '0 12px 40px rgba(59,130,246,0.2)' }}>
      <CardContent>
        {Content}
      </CardContent>
    </Card>
  );
}


