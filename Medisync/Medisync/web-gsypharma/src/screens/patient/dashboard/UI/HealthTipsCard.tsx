import React, { useState, useEffect } from 'react';
import { Box, Typography, IconButton, Stack } from '@mui/material';
import { Lightbulb, ChevronLeft, ChevronRight, Droplets, Moon, Apple, Dumbbell, Brain, Heart, Shield, Pill, Stethoscope, Activity, Eye } from 'lucide-react';
import { getGlassStyle } from '../../appointment/UI/glassStyles';

const iconMap: { [key: string]: any } = {
  Droplets, Moon, Apple, Dumbbell, Brain, Heart, Shield, Pill, Stethoscope, Activity, Eye,
};

const defaultTips = [
  {
    id: 1,
    icon: 'Droplets',
    color: '#3b82f6',
    bgColor: '#eff6ff',
    title: 'Stay Hydrated',
    tip: 'Drink at least 8 glasses of water daily to keep your body functioning optimally.',
    category: 'Hydration',
  },
  {
    id: 2,
    icon: 'Moon',
    color: '#8b5cf6',
    bgColor: '#f5f3ff',
    title: 'Quality Sleep',
    tip: 'Aim for 7-9 hours of sleep each night for better memory and immunity.',
    category: 'Rest',
  },
  {
    id: 3,
    icon: 'Apple',
    color: '#10b981',
    bgColor: '#ecfdf5',
    title: 'Eat Balanced',
    tip: 'Include fruits, vegetables, and lean proteins in every meal.',
    category: 'Nutrition',
  },
  {
    id: 4,
    icon: 'Dumbbell',
    color: '#f59e0b',
    bgColor: '#fffbeb',
    title: 'Stay Active',
    tip: '30 minutes of moderate exercise daily improves your health.',
    category: 'Exercise',
  },
];

export const HealthTipsCard: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const glassStyle = getGlassStyle(isDark);

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % defaultTips.length);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + defaultTips.length) % defaultTips.length);
  };

  useEffect(() => {
    const timer = setInterval(handleNext, 8000);
    return () => clearInterval(timer);
  }, []);

  const tip = defaultTips[currentIndex];
  const IconComponent = iconMap[tip.icon] || Heart;

  return (
    <Box sx={{
      ...glassStyle,
      p: 3,
      mb: 4,
      position: 'relative',
      overflow: 'hidden',
      transition: 'all 0.3s ease'
    }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Stack sx={{ flexDirection: 'row', gap: 1, alignItems: 'center' }}>
          <Box sx={{ p: 1, borderRadius: 2, bgcolor: isDark ? 'rgba(245,158,11,0.1)' : '#fffbeb', display: 'flex' }}>
            <Lightbulb size={20} color="#f59e0b" />
          </Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Health Tips</Typography>
        </Stack>
        <Stack sx={{ flexDirection: 'row', gap: 1, alignItems: 'center' }}>
          <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: 1, mr: 1 }}>
            {currentIndex + 1} / {defaultTips.length}
          </Typography>
          <IconButton size="small" onClick={handlePrev} sx={{ bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)' }}>
            <ChevronLeft size={16} />
          </IconButton>
          <IconButton size="small" onClick={handleNext} sx={{ bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)' }}>
            <ChevronRight size={16} />
          </IconButton>
        </Stack>
      </Box>

      <Stack sx={{ flexDirection: 'row', gap: 3, alignItems: 'center', animation: 'fadeIn 0.5s ease-in-out' }}>
        <Box sx={{
          p: 2,
          borderRadius: 4,
          bgcolor: isDark ? `${tip.color}20` : tip.bgColor,
          color: tip.color,
          display: 'flex',
          boxShadow: `0 8px 24px ${tip.color}15`
        }}>
          <IconComponent size={32} />
        </Box>
        <Box sx={{ flex: 1 }}>
          <Stack sx={{ flexDirection: 'row', gap: 1, alignItems: 'center', mb: 0.5 }}>
            <Typography variant="h6" sx={{ fontWeight: 900 }}>{tip.title}</Typography>
            <Box sx={{
              px: 1,
              py: 0.25,
              borderRadius: 1,
              bgcolor: isDark ? `${tip.color}30` : tip.bgColor,
              color: tip.color,
              fontSize: '0.65rem',
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: 0.5
            }}>
              {tip.category}
            </Box>
          </Stack>
          <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 600, lineHeight: 1.6 }}>
            {tip.tip}
          </Typography>
        </Box>
      </Stack>

      {/* Progress Dots */}
      <Stack sx={{ flexDirection: 'row', gap: 1, mt: 3, justifyContent: 'center' }}>
        {defaultTips.map((_, i) => (
          <Box key={i} sx={{
            width: i === currentIndex ? 24 : 6,
            height: 6,
            borderRadius: 3,
            bgcolor: i === currentIndex ? 'primary.main' : isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)',
            transition: 'all 0.3s ease'
          }} />
        ))}
      </Stack>
    </Box>
  );
};
