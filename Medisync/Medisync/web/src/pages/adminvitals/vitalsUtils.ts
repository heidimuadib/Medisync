import React from 'react';
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import StraightenIcon from '@mui/icons-material/Straighten';
import MonitorHeartIcon from '@mui/icons-material/MonitorHeart';
import DeviceThermostatIcon from '@mui/icons-material/DeviceThermostat';
import FavoriteIcon from '@mui/icons-material/Favorite';
import AirIcon from '@mui/icons-material/Air';
import WaterDropIcon from '@mui/icons-material/WaterDrop';

import { AdminPatientVital } from '../../services/adminVitals.service';

export function formatRelativeTime(timestamp?: string | null) {
  if (!timestamp) return 'Unknown time';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return 'Unknown time';
  const diffMs = Date.now() - date.getTime();
  const diffMinutes = Math.floor(diffMs / 60000);
  if (diffMinutes < 1) return 'Just now';
  if (diffMinutes < 60) return `${diffMinutes} min ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} hr${diffHours > 1 ? 's' : ''} ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  const diffWeeks = Math.floor(diffDays / 7);
  if (diffWeeks < 4) return `${diffWeeks} wk${diffWeeks > 1 ? 's' : ''} ago`;
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return `${diffMonths} mo${diffMonths > 1 ? 's' : ''} ago`;
  const diffYears = Math.floor(diffDays / 365);
  return `${diffYears} yr${diffYears > 1 ? 's' : ''} ago`;
}

export interface VitalsMetricRow {
  label: string;
  value: string | number | null | undefined;
  unit?: string;
  icon: React.ReactNode;
}

export function vitalsMetricRows(vital: AdminPatientVital): VitalsMetricRow[] {
  return [
    {
      label: 'Weight',
      value: vital.weight_kg,
      unit: vital.weight_kg != null ? 'kg' : undefined,
      icon: React.createElement(FitnessCenterIcon, { fontSize: 'small', color: 'primary' }),
    },
    {
      label: 'Height',
      value: vital.height_cm,
      unit: vital.height_cm != null ? 'cm' : undefined,
      icon: React.createElement(StraightenIcon, { fontSize: 'small', color: 'warning' }),
    },
    {
      label: 'Blood Pressure',
      value: vital.systolic_bp != null && vital.diastolic_bp != null ? `${vital.systolic_bp}/${vital.diastolic_bp}` : null,
      unit: vital.systolic_bp != null && vital.diastolic_bp != null ? 'mmHg' : undefined,
      icon: React.createElement(MonitorHeartIcon, { fontSize: 'small', color: 'error' }),
    },
    {
      label: 'Temperature',
      value: vital.temperature_c,
      unit: vital.temperature_c != null ? '°C' : undefined,
      icon: React.createElement(DeviceThermostatIcon, { fontSize: 'small', color: 'warning' }),
    },
    {
      label: 'Heart Rate',
      value: vital.heart_rate_bpm,
      unit: vital.heart_rate_bpm != null ? 'bpm' : undefined,
      icon: React.createElement(FavoriteIcon, { fontSize: 'small', color: 'error' }),
    },
    {
      label: 'Respiratory Rate',
      value: vital.respiratory_rate_bpm,
      unit: vital.respiratory_rate_bpm != null ? 'bpm' : undefined,
      icon: React.createElement(AirIcon, { fontSize: 'small', color: 'info' }),
    },
    {
      label: 'Oxygen Saturation',
      value: vital.oxygen_saturation_pct,
      unit: vital.oxygen_saturation_pct != null ? '%' : undefined,
      icon: React.createElement(WaterDropIcon, { fontSize: 'small', color: 'success' }),
    },
  ].filter((metric) => metric.value !== null && metric.value !== undefined && metric.value !== '');
}
