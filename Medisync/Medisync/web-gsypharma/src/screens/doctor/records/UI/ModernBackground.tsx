import React from 'react';
import { Box, useTheme } from '@mui/material';

/**
 * ModernBackground — Performance-Optimized
 * 
 * Previous version used 3 animated orbs with `filter: blur(80px)` and infinite
 * CSS animations. Each orb forced the GPU to re-composite an 80px blur every frame
 * (≈60x/sec), which is the single most expensive CSS operation possible.
 * 
 * This version uses:
 * - Static radial-gradient (computed once, cached by GPU)
 * - A lightweight SVG pattern (rasterized once)
 * - Zero animations, zero blur filters
 * - `will-change: auto` to avoid layer promotion overhead
 */
export const ModernBackground: React.FC = React.memo(() => {
    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';

    return (
        <Box sx={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: -1,
            overflow: 'hidden',
            pointerEvents: 'none', // Prevent this layer from intercepting clicks
            bgcolor: isDark ? '#020617' : '#f8fafc',
            backgroundImage: isDark 
                ? 'radial-gradient(ellipse 80% 50% at 10% 20%, rgba(59, 130, 246, 0.12) 0%, transparent 60%), radial-gradient(ellipse 60% 40% at 85% 75%, rgba(139, 92, 246, 0.08) 0%, transparent 55%), radial-gradient(ellipse 40% 30% at 50% 50%, rgba(20, 184, 166, 0.06) 0%, transparent 50%)'
                : 'radial-gradient(ellipse 80% 50% at 10% 20%, rgba(59, 130, 246, 0.05) 0%, transparent 60%), radial-gradient(ellipse 60% 40% at 85% 75%, rgba(139, 92, 246, 0.04) 0%, transparent 55%)',
        }}>
            {/* Static medical grid pattern — rasterized once */}
            <Box sx={{
                position: 'absolute',
                width: '100%',
                height: '100%',
                opacity: isDark ? 0.15 : 0.06,
                backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%2364748b' fill-opacity='0.4'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
                backgroundRepeat: 'repeat',
            }} />
        </Box>
    );
});

ModernBackground.displayName = 'ModernBackground';
